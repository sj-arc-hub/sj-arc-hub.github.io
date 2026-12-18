import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('private applications, revision checks and atomic approval',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb);
 create table auth.identities(user_id uuid references auth.users(id),provider text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
 alter table storage.objects enable row level security;
 grant select,insert,update,delete on storage.objects to anon,authenticated;`);
 for(const f of ['001-site-foundation','003-community','008-applications','008-applications','009-dual-tracks'])await db.exec(await readFile(new URL('../supabase/'+f+'.sql',import.meta.url),'utf8'));
 const [a,b,c]=[1,2,3].map(n=>'00000000-0000-4000-8000-00000000000'+n);
 await db.exec(`insert into auth.users(id) values('${a}'),('${b}'),('${c}');update profiles set role='admin' where id='${a}';set role authenticated;`);
 const login=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
 const submit=(name,no,rev=-1,consent=true)=>db.query('select submit_application($1,$2)',[JSON.stringify({name,student_no:no,department:'학과',enrollment:'졸업생',interests:['조종'],motivation:'학습',consent}),rev]);
 const review=(id,rev,paid=true,action='approve',member=null)=>db.query("select review_application($1,$2,$3,$4,'개발',$5,'보완')",[id,rev,action,paid,member]);
 await login(b);await assert.rejects(submit('이름','123',-1,false));await submit('이름','123');await assert.rejects(review(b,0));
 await login(c);assert.equal((await db.query('select * from club_applications')).rows.length,0);
 await assert.rejects(db.query("update club_applications set state='approved'"));
 await login(a);await assert.rejects(review(b,0,false));await review(b,0,false,'return');
 await login(b);await submit('이름','123',1);
 await login(a);await assert.rejects(review(b,0));await review(b,2);await assert.rejects(review(b,2));
 assert.equal((await db.query("select count(*)::int n from club_members m join profiles p on p.id=m.user_id where p.role='member' and m.level=1 and m.other_level=1")).rows[0].n,1);
 await login(c);await submit('기존','123');await login(a);await assert.rejects(review(c,0));
 assert.equal((await db.query('select * from club_members')).rows.length,1);
 await review(c,0,false,'return');await login(c);await submit('기존','456',1);
 await login(a);const m=(await db.query("insert into club_members(name,track,level,other_level,score) values('기존','운영',2,3,78) returning id")).rows[0];
 await assert.rejects(review(c,2));await review(c,2,true,'approve',m.id);
 assert.deepEqual((await db.query('select level,other_level,score from club_members where user_id=$1',[c])).rows,[{level:2,other_level:3,score:78}]);
 }finally{await db.close()}
});
