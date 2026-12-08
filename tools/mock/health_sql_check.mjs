// Runs the real health-check SQL (public.ld_health) against pglite, with stand-ins for the cron and net extensions.
// Usage: node tools/mock/health_sql_check.mjs '<scenario json>'   (or the scenario on stdin)
// Scenario: {file?:'11-health-dot.sql', remind?:'ok'|'never', recs:[{col,id,flat,ago_h?,upd_ago_h?}]}
//   ago_h sets flat.at to that many hours ago (ms); upd_ago_h sets updated_at that many hours ago.
// Prints {ret, health (meta/agent-health flat), proposals:[ids], ids:[all ids]} as JSON.
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
const arg=process.argv[2]||fs.readFileSync(0,'utf8');const S=JSON.parse(arg||'{}');
const rd=f=>fs.readFileSync(new URL('../../app/cloud/'+f,import.meta.url),'utf8');
const pg=new PGlite();
await pg.exec(`create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create role authenticated; create role anon; create role service_role;`);
await pg.exec(rd('1-database.sql'));
/* stand-ins for pg_cron and pg_net: only the columns ld_health reads */
await pg.exec(`create schema cron; create schema net;
create table cron.job(jobid int primary key, jobname text);
create table cron.job_run_details(jobid int, start_time timestamptz, status text);
create table net._http_response(id serial, status_code int, created timestamptz default now());
create function cron.schedule(n text, s text, c text) returns int language sql as $$ select 1 $$;`);
const uid='11111111-1111-1111-1111-111111111111',em='test@example.com';
await pg.query('insert into auth.users values($1,$2)',[uid,em]);
if((S.remind||'ok')==='ok')await pg.exec(`insert into cron.job values(1,'ld-remind');
insert into cron.job_run_details values(1, now()-interval '3 minutes','succeeded');
insert into net._http_response(status_code) values(200),(200),(200);`);
const now=Date.now();
const recs=[{col:'config',id:'main',flat:{}},...(S.recs||[])];
for(const r of recs){
  const f={...(r.flat||{})};if(r.ago_h!=null)f.at=now-r.ago_h*36e5;
  await pg.query('select public.service_put($1,$2,$3,$4::jsonb)',[em,r.col,r.id,JSON.stringify(f)]);
  if(r.upd_ago_h!=null)await pg.query(`update public.records set updated_at=now()-($1||' hours')::interval where col=$2 and id=$3`,[String(r.upd_ago_h),r.col,r.id]);
}
await pg.exec(rd(S.file||'11-health-dot.sql'));
const ret=(await pg.query('select public.ld_health() as r')).rows[0].r;
const all=(await pg.query('select col,id,flat from public.records order by col,id')).rows;
const h=all.find(x=>x.col==='meta'&&x.id==='agent-health');
console.log(JSON.stringify({ret,health:h?h.flat:null,proposals:all.filter(x=>x.col==='proposals').map(x=>x.id),ids:all.map(x=>x.col+'/'+x.id)}));
