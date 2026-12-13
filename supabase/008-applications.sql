-- After 006. Existing memberships remain valid.
begin;
create table if not exists public.club_applications(
 user_id uuid primary key references auth.users(id) on delete cascade,
 name text not null check(length(name) between 1 and 80),
 student_no text not null check(student_no ~ '^[0-9A-Za-z-]{3,24}$'),
 department text not null check(length(department) between 1 and 100),
 enrollment text not null check(enrollment in ('재학생','휴학생','졸업생')),
 interests text[] not null check(cardinality(interests) between 1 and 4 and interests <@ array['기체 제작','조종','소프트웨어','자율비행']),
 motivation text not null check(length(motivation) between 1 and 1000),
 consent_at timestamptz not null default now(),
 state text not null default 'submitted' check(state in ('submitted','returned','approved')),
 feedback text not null default '' check(length(feedback)<=500),
 fee_checked_at timestamptz, reviewed_by uuid references auth.users(id) on delete set null,
 revision bigint not null default 0, updated_at timestamptz not null default now()
);
alter table public.club_applications enable row level security;
revoke all on public.club_applications from public,anon,authenticated;
grant select on public.club_applications to authenticated;
drop policy if exists application_read on public.club_applications;
create policy application_read on public.club_applications for select to authenticated
 using(user_id=(select auth.uid()) or (select private.is_admin()));
create unique index if not exists approved_student on public.club_applications(lower(student_no)) where state='approved';
drop trigger if exists application_version on public.club_applications;
create trigger application_version before update on public.club_applications for each row execute function private.cm_touch();

create or replace function public.submit_application(p_data jsonb,p_revision bigint) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); old_app public.club_applications;
begin
 perform 1 from public.profiles where id=uid and role='pending' for update;
 if not found or p_data->'consent' is distinct from 'true'::jsonb then raise exception 'Pending account and consent required' using errcode='42501'; end if;
 select * into old_app from public.club_applications where user_id=uid for update;
 if coalesce(old_app.revision,-1) is distinct from p_revision or old_app.state='submitted' then raise exception 'Refresh application' using errcode='40001'; end if;
 insert into public.club_applications(user_id,name,student_no,department,enrollment,interests,motivation)
 values(uid,btrim(p_data->>'name'),btrim(p_data->>'student_no'),btrim(p_data->>'department'),p_data->>'enrollment',
 array(select jsonb_array_elements_text(p_data->'interests')),btrim(p_data->>'motivation'))
 on conflict(user_id) do update set name=excluded.name,student_no=excluded.student_no,department=excluded.department,
 enrollment=excluded.enrollment,interests=excluded.interests,motivation=excluded.motivation,
 consent_at=now(),state='submitted',feedback='',reviewed_by=null,fee_checked_at=null;
end $$;

create or replace function public.review_application(p_user uuid,p_revision bigint,p_action text,p_paid boolean,p_track text,p_member uuid,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare app public.club_applications; linked uuid;
begin
 if not private.is_admin() or p_user=auth.uid() then raise exception 'Administrator required' using errcode='42501'; end if;
 perform 1 from public.profiles where id=p_user and role='pending' for update;
 if not found then raise exception 'Account changed' using errcode='40001'; end if;
 select * into app from public.club_applications where user_id=p_user and state='submitted' and revision=p_revision for update;
 if not found then raise exception 'Application changed' using errcode='40001'; end if;
 if p_action='return' and length(btrim(p_note))>0 then
  update public.club_applications set state='returned',feedback=btrim(p_note),reviewed_by=auth.uid() where user_id=p_user;
  return;
 end if;
 if p_action is distinct from 'approve' or p_paid is not true then raise exception 'Check fee or provide feedback'; end if;
 lock table public.club_members in share row exclusive mode;
 select id into linked from public.club_members where user_id=p_user;
 if linked is not null and linked is distinct from p_member then raise exception 'Already linked' using errcode='40001'; end if;
 if p_member is null then
  if exists(select 1 from public.club_members where name=app.name and user_id is null) then raise exception 'Check existing roster' using errcode='40001'; end if;
  insert into public.club_members(user_id,name,track,change_reason) values(p_user,app.name,p_track,'가입 승인');
 else
  update public.club_members set user_id=p_user,change_reason='가입 승인 · 기존 명단 연결'
   where id=p_member and active and (user_id=p_user or (user_id is null and name=app.name));
  if not found then raise exception 'Check roster' using errcode='40001'; end if;
 end if;
 update public.club_applications set state='approved',fee_checked_at=now(),reviewed_by=auth.uid() where user_id=p_user;
 update public.profiles set role='member' where id=p_user;
 insert into public.account_events(actor_id,user_id,before_role,after_role) values(auth.uid(),p_user,'pending','member');
end $$;
revoke all on function public.submit_application(jsonb,bigint),public.review_application(uuid,bigint,text,boolean,text,uuid,text) from public,anon,authenticated;
grant execute on function public.submit_application(jsonb,bigint),public.review_application(uuid,bigint,text,boolean,text,uuid,text) to authenticated;
create or replace function public.cm_manage_account(p_user uuid,p_role text,p_member uuid,p_expected_role text) returns void
language plpgsql security definer set search_path='' as $$
declare role_before text;
begin
  if not private.is_admin() then raise exception 'Administrator role required' using errcode='42501'; end if;
  select role into role_before from public.profiles where id=p_user for update;
  if role_before is null or role_before<>p_expected_role then raise exception 'Account changed. Refresh.' using errcode='40001'; end if;
  if p_user=auth.uid() or p_role not in ('pending','member','admin') then raise exception 'Cannot change your own administrator role' using errcode='42501'; end if;
  if role_before='pending' and p_role='member' and exists(select 1 from public.club_applications where user_id=p_user and state in ('submitted','returned')) then raise exception 'Review application first' using errcode='40001'; end if;
  if p_role='member' then
    update public.club_members set user_id=p_user,change_reason='Google 계정 연결 및 동아리원 승인'
      where id=p_member and active and (user_id is null or user_id=p_user);
    if not found then raise exception 'Select an active unlinked member record' using errcode='22023'; end if;
  end if;
  update public.profiles set role=p_role where id=p_user;
  insert into public.account_events(actor_id,user_id,before_role,after_role) values(auth.uid(),p_user,role_before,p_role);
end $$;
notify pgrst,'reload schema';
commit;
