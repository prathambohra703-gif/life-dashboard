// Local stand-in for Supabase: real Postgres (pglite) running the real 1-database.sql, behind the same URLs the app calls.
import {PGlite} from '@electric-sql/pglite';
import http from 'node:http';import fs from 'node:fs';import vm from 'node:vm';
/* the real feed builder, the same file the cloud function inlines */
vm.runInThisContext(fs.readFileSync(new URL('../../app/cal-core.js',import.meta.url),'utf8'));const CalCore=globalThis.CalCore;
vm.runInThisContext(fs.readFileSync(new URL('../../app/health-core.js',import.meta.url),'utf8'));const HealthCore=globalThis.HealthCore;
const pg=new PGlite();
await pg.exec(`create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create role authenticated; create role anon; create role service_role;`);
await pg.exec(fs.readFileSync(new URL('../../app/cloud/1-database.sql',import.meta.url),'utf8'));
const USERS={'test@example.com':{pw:'pw',id:'11111111-1111-1111-1111-111111111111'},'looksync@example.com':{pw:'pw',id:'22222222-2222-2222-2222-222222222222'},'fit@example.com':{pw:'pw',id:'33333333-3333-3333-3333-333333333333'},'max@example.com':{pw:'pw',id:'44444444-4444-4444-4444-444444444444'},'mealq@example.com':{pw:'pw',id:'55555555-5555-5555-5555-555555555555'}};
for(const [em,u] of Object.entries(USERS))await pg.query('insert into auth.users values($1,$2)',[u.id,em]);
let down=false,maxOff=false,maxLast=null,maxBusy=false,maxReplies=[],maxCalls=0;
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'});res.end(JSON.stringify(obj))};
let chain=Promise.resolve();
http.createServer((req,res)=>{
  if(req.method==='OPTIONS')return send(res,200,{});
  let b='';req.on('data',d=>b+=d);req.on('end',()=>{chain=chain.then(async()=>{
    try{
      const u=new URL(req.url,'http://x');const body=u.searchParams.get('health')!==null?{}:(b?JSON.parse(b):{});
      if(u.pathname==='/__down'){down=body.down;return send(res,200,{down})}
      if(u.pathname==='/__dump'){const r=await pg.query('select col,id,flat,ft,seq from records order by seq');return send(res,200,r.rows)}
      if(u.pathname==='/__max'){if('off' in body)maxOff=!!body.off;if('busy' in body)maxBusy=!!body.busy;if('replies' in body){maxReplies=body.replies||[];maxCalls=0}return send(res,200,{off:maxOff,last:maxLast,calls:maxCalls})}
      if(down){res.destroy();return}
      /* what the "remind" function's put action does: the same collection check, then the real service_put SQL */
      if(u.pathname==='/__put'){
        if(!['meta','proposals','notes'].includes(body.col))return send(res,400,{error:'only meta, proposals and notes can be written this way'});
        await pg.query('select service_put($1,$2,$3,$4::jsonb)',[body.email,body.col,body.id,JSON.stringify(body.data)]);return send(res,200,{ok:true});
      }
      /* stand-in for the "max" edge function (Gemini): canned replies, same request and reply shape */
      if(u.pathname==='/functions/v1/max'){
        const tok=(req.headers.authorization||'').replace('Bearer ','');if(!tok.startsWith('tok:'))return send(res,401,{error:'Not signed in'});
        if(maxOff)return send(res,503,{error:'Max is not switched on yet'});
        if(maxBusy)return send(res,429,{error:'Max is busy (free limit reached). Try again in a minute.'});
        const pr=String(body.prompt||'');maxLast={prompt:pr,images:(body.images||[]).length};
        /* test-scripted replies, oldest first; the last one repeats */
        maxCalls++;if(maxReplies.length)return send(res,200,{result:maxReplies.length>1?maxReplies.shift():maxReplies[0]});
        if(pr.includes('NOT_FOOD_TEST'))return send(res,200,{result:{items:[],note:'That does not sound like food.',save_name:''}});
        /* default: three foods whose quotes are in "100 g roti, 150 g dal, 100 g paneer sabzi" */
        const it=(name,kind,n,quote,kcal,p,c,f)=>({name,kind,base:'',amount:{n,unit:'g',quote},size:{grams:0,quote:''},unit_grams:0,per100:{kcal,p,c,f},adds:[],kcal:0,p:0,c:0,f:0});
        return send(res,200,{result:{items:[it('Roti','packaged',100,'100 g roti',210,7,42,5),it('Dal tadka','fried',150,'150 g dal',100,5.67,13.33,3),it('Paneer sabzi','fried',100,'100 g paneer sabzi',260,13,8,20)],note:'Mess sabzi numbers are for the weights you gave.',save_name:'Roti dal paneer'}});
      }
      /* Fitbit sync: same steps as the function (token format, 64 KB, normalise), then the real service_health SQL */
      if(u.pathname==='/functions/v1/remind'&&u.searchParams.get('health')!==null){
        const ht=u.searchParams.get('health');
        if(req.method!=='POST'||!/^[A-Za-z0-9_-]{20,64}$/.test(ht))return send(res,404,{error:'not found'});
        if(b.length>65536)return send(res,413,{error:'too large'});
        let pj;try{pj=JSON.parse(b)}catch(e){return send(res,400,{error:'Body must be JSON'})}
        const norm=HealthCore.normalize(pj);
        if(!norm.days.length&&!norm.workouts.length)return send(res,400,{error:'No usable day in the body.'});
        const r=await pg.query('select service_health($1,$2::jsonb) as r',[ht,JSON.stringify(norm)]);
        const out=r.rows[0].r;if(!out)return send(res,404,{error:'not found'});
        return send(res,out.ok===false?400:200,out);
      }
      if(u.pathname==='/functions/v1/remind'&&req.method==='GET'){
        const cal=u.searchParams.get('cal');
        if(cal===null)return send(res,200,{publicKey:''});
        const r=/^[A-Za-z0-9_-]{20,64}$/.test(cal)?await pg.query('select service_calendar($1) as f',[cal]):{rows:[]};
        const f=r.rows[0]&&r.rows[0].f;
        if(!f){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Access-Control-Allow-Origin':'*'});return res.end('Calendar not found.')}
        res.writeHead(200,{'Content-Type':'text/calendar; charset=utf-8','Cache-Control':'max-age=900','Access-Control-Allow-Origin':'*'});
        return res.end(CalCore.build(Array.isArray(f.items)?f.items:[],{tz:'Asia/Kolkata',stamp:Number(f.at)||Date.now()}));
      }
      if(u.pathname==='/auth/v1/token'){
        if(u.searchParams.get('grant_type')==='password'){const x=USERS[body.email];if(!x||x.pw!==body.password)return send(res,400,{error_description:'Invalid login credentials'});return send(res,200,{access_token:'tok:'+x.id,refresh_token:'ref:'+x.id,expires_in:3600})}
        const id=String(body.refresh_token||'').slice(4);return send(res,200,{access_token:'tok:'+id,refresh_token:'ref:'+id,expires_in:3600});
      }
      const m=u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
      if(m){
        const tok=(req.headers.authorization||'').replace('Bearer ','');if(!tok.startsWith('tok:'))return send(res,401,{message:'JWT invalid'});
        await pg.query(`select set_config('app.uid',$1,false)`,[tok.slice(4)]);
        let r;
        if(m[1]==='push_records')r=await pg.query('select * from push_records($1::jsonb)',[JSON.stringify(body.recs)]);
        else if(m[1]==='pull_records')r=await pg.query('select * from pull_records($1,$2)',[body.since||0,body.lim||500]);
        else if(m[1]==='save_push_sub'){await pg.query('select save_push_sub($1,$2,$3,$4)',[body.endpoint,body.p256dh,body.auth,body.label||null]);return send(res,200,null)}
        else return send(res,404,{message:'no such function'});
        return send(res,200,r.rows.map(x=>({...x,seq:Number(x.seq)})));
      }
      send(res,404,{message:'not found'});
    }catch(e){send(res,500,{message:String(e.message||e)})}
  })});
}).listen(+process.env.MPORT||8790,()=>console.log('mock up'));
