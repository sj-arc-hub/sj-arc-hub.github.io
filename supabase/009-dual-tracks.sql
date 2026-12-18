-- Apply after 008. Keep the original track, level, score, dates, IDs and event snapshots.
begin;
set local lock_timeout='8s';
alter table public.club_members
  add column if not exists other_level integer not null default 1
    check (other_level between 1 and case when track='운영' then 4 else 3 end),
  add column if not exists other_promoted_on date;

-- A cached single-track editor must not relabel either set of achievements.
create or replace function private.cm_keep_track() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.track is distinct from old.track then
    raise exception 'Original track is fixed. Refresh the roster.' using errcode='40001';
  end if;
  return new;
end $$;
revoke all on function private.cm_keep_track() from public,anon,authenticated;
create or replace trigger cm_keep_track before update of track on public.club_members
  for each row execute function private.cm_keep_track();

-- Only the uniqueness rule changes. No membership, post or review rows are rewritten.
create unique index if not exists cm_one_pending_per_track
  on public.promotion_requests(member_id,track) where status='submitted';
drop index if exists public.cm_one_pending_promotion;

create or replace view public.member_directory with (security_barrier=true) as
  select id,name,track,level,score,promoted_on,other_level,other_promoted_on,
    case track when '운영' then level else other_level end as operation_level,
    case track when '개발' then level else other_level end as development_level,
    greatest(level,other_level) as highest_level
  from public.club_members where active;
grant select on public.member_directory to anon,authenticated;

create or replace function public.cm_import_members(p_rows jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare row_data jsonb; added integer:=0;
begin
  if not private.is_admin() then raise exception 'Administrator role required' using errcode='42501'; end if;
  if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 200 then raise exception 'Import 1 to 200 rows' using errcode='22023'; end if;
  -- Serializes bulk imports so two concurrent batches cannot silently duplicate names.
  lock table public.club_members in share row exclusive mode;
  for row_data in select value from jsonb_array_elements(p_rows) loop
    if exists(select 1 from public.club_members where name=trim(row_data->>'name')) then
      raise exception 'Duplicate member name' using errcode='23505';
    end if;
    insert into public.club_members(name,track,level,score,change_reason)
      values(trim(row_data->>'name'),row_data->>'track',(row_data->>'level')::integer,(row_data->>'score')::integer,'명단 일괄 등록');
    added:=added+1;
  end loop;
  return added;
end $$;

create or replace function public.cm_create_track_post(p_category text,p_title text,p_body text,p_link text,p_kind text,p_track text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result public.community_posts; m public.club_members; display text; chosen text; current_lv integer;
begin
  if not private.cm_member() or (p_category='공지' and not private.is_admin()) then raise exception 'Member role required' using errcode='42501'; end if;
  select * into m from public.club_members where user_id=auth.uid() and active;
  select coalesce(nullif(m.name,''),nullif(display_name,''),'동아리원') into display from public.profiles where id=auth.uid();
  insert into public.community_posts(author_id,author_name,category,title,body,link)
    values(auth.uid(),display,p_category,p_title,p_body,p_link) returning * into result;
  if p_category='승급자료' then
    if m.id is null then raise exception 'Link an active member record first' using errcode='22023'; end if;
    chosen:=coalesce(p_track,m.track);
    if chosen not in ('운영','개발') then raise exception 'Invalid track' using errcode='22023'; end if;
    current_lv:=case when chosen=m.track then m.level else m.other_level end;
    if current_lv is null or current_lv >= (case when chosen='운영' then 3 else 4 end) then
      raise exception 'No next level for this track' using errcode='22023';
    end if;
    insert into public.promotion_requests(post_id,member_id,track,from_level,target_level,evidence_kind)
      values(result.id,m.id,chosen,current_lv,current_lv+1,p_kind);
  end if;
  return to_jsonb(result);
end $$;

revoke all on function public.cm_create_track_post(text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.cm_create_track_post(text,text,text,text,text,text) to authenticated;

-- Keep the existing RPC for clients that omit the track.
create or replace function public.cm_create_post(p_category text,p_title text,p_body text,p_link text,p_kind text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select public.cm_create_track_post(p_category,p_title,p_body,p_link,p_kind,null);
$$;

create or replace function public.cm_post_action(p_id uuid,p_revision bigint,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.community_posts; r public.promotion_requests; m public.club_members;
begin
  select * into p from public.community_posts where id=p_id for update;
  if not private.cm_member() or p.id is null or (p.author_id<>auth.uid() and not private.is_admin()) then raise exception 'Post ownership required' using errcode='42501'; end if;
  if p.category='공지' and not private.is_admin() then raise exception 'Administrator role required' using errcode='42501'; end if;
  if p.revision<>p_revision then raise exception 'Post changed. Refresh.' using errcode='40001'; end if;
  select * into r from public.promotion_requests where post_id=p_id for update;
  if p_action='publish' then
    if p.state<>'draft' then raise exception 'Save a draft first' using errcode='22023'; end if;
    if char_length(trim(p.body))<10 then raise exception 'Write at least 10 characters' using errcode='22023'; end if;
    if r.id is not null then
      select * into m from public.club_members where id=r.member_id for update;
      if not m.active or m.user_id is distinct from p.author_id or r.track not in ('운영','개발')
       or (case when m.track=r.track then m.level else m.other_level end) is distinct from r.from_level then raise exception 'Member level changed. Create a new request.' using errcode='40001'; end if;
      if p.link='' and not exists(select 1 from public.post_files where post_id=p_id) then raise exception 'Attach evidence or add its URL' using errcode='22023'; end if;
      update public.promotion_requests set status='submitted',attempt=attempt+1,submitted_at=now(),reviewed_at=null where id=r.id;
    end if;
    update public.community_posts set state='published' where id=p_id returning * into p;
  elsif p_action in ('unpublish','archive') then
    if r.status in ('submitted','approved') then raise exception 'Submitted evidence is locked' using errcode='42501'; end if;
    update public.community_posts set state=case when p_action='archive' then 'archived' else 'draft' end where id=p_id returning * into p;
  elsif p_action='pin' then
    if not private.is_admin() then raise exception 'Administrator role required' using errcode='42501'; end if;
    update public.community_posts set pinned=not pinned where id=p_id returning * into p;
  else raise exception 'Unknown action' using errcode='22023'; end if;
  return to_jsonb(p);
end $$;
create or replace function public.cm_review(p_request uuid,p_attempt integer,p_decision text,p_comment text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.promotion_requests; m public.club_members; p public.community_posts;
begin
  if not private.is_admin() then raise exception 'Administrator role required' using errcode='42501'; end if;
  -- Same lock order as submission prevents a review/submission deadlock.
  select cp.* into p from public.community_posts cp join public.promotion_requests pr on pr.post_id=cp.id where pr.id=p_request for update of cp;
  select * into r from public.promotion_requests where id=p_request for update;
  if r.id is null or r.status<>'submitted' or r.attempt<>p_attempt or p.state<>'published' then raise exception 'Review state changed. Refresh.' using errcode='40001'; end if;
  if p.author_id=auth.uid() then raise exception 'A different administrator must review your request' using errcode='42501'; end if;
  if p_decision not in ('approved','rejected') or char_length(trim(p_comment))<2 or char_length(p_comment)>2000 then raise exception 'Review comment required' using errcode='22023'; end if;
  if p_decision='approved' then
    select * into m from public.club_members where id=r.member_id for update;
    if not m.active or m.user_id is distinct from p.author_id or r.track not in ('운영','개발')
       or (case when m.track=r.track then m.level else m.other_level end) is distinct from r.from_level then raise exception 'Member level changed. Refresh.' using errcode='40001'; end if;
    update public.club_members set
      level=case when m.track=r.track then r.target_level else m.level end,
      promoted_on=case when m.track=r.track then current_date else m.promoted_on end,
      other_level=case when m.track<>r.track then r.target_level else m.other_level end,
      other_promoted_on=case when m.track<>r.track then current_date else m.other_promoted_on end,
      change_reason='승급자료 승인: '||(case r.track when '운영' then '운용' else '개발' end)||' · '||p.title where id=m.id;
  end if;
  insert into public.promotion_reviews(request_id,reviewer_id,decision,comment,attempt,snapshot)
    values(r.id,auth.uid(),p_decision,trim(p_comment),r.attempt,jsonb_build_object('post',to_jsonb(p),'files',
      coalesce((select jsonb_agg(to_jsonb(f)) from public.post_files f where f.post_id=p.id),'[]'::jsonb)));
  update public.promotion_requests set status=p_decision,reviewed_at=now() where id=r.id;
  -- Rejected evidence stays public. The author can explicitly return it to a draft.
end $$;

notify pgrst,'reload schema';
commit;
