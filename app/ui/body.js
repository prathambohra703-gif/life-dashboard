/* Body section: Train and Fuel. Hero, segment, then standard and quiet cards. See DESIGN.md.
   Train composes the existing card markup from the old vTrain (sets, rest timer, notes, PRs, library).
   Fuel is Max, an AI meal agent (Gemini through the Supabase "max" function), plus one-tap usual meals. */
(function(){
  if(typeof vTrain!=='function'||typeof vFuel!=='function'||typeof secHero!=='function')return;
  const oldTrain=vTrain,oldWrap=(typeof xWrap==='function')?xWrap:null;

  /* ---------- shared ---------- */
  function seg(v){return '<div data-body-seg="1">'+subNav([['train','Train'],['fuel','Fuel']],v,'tab')+'</div>'}
  function part(root,sel,h2){
    const list=root.querySelectorAll(sel);
    for(const el of list){const h=el.querySelector('h2');if(h&&h.textContent.trim().indexOf(h2)===0)return el}
    return null;
  }
  const quiet=h=>String(h||'').replace('<section class="card">','<section class="card quiet">');

  /* ---------- Exercise library: a sheet that also logs lifts (add to a day, or swap a planned lift) ---------- */
  function libCard2(){
    return '<section class="card"><h2>Exercise library<small>'+CUE_LIST.length+' lifts with form cues</small></h2><button class="btn sm" data-act="bodylib">Browse the library</button></section>';
  }
  const exDay=d=>Array.isArray(day(d).extraEx)?day(d).extraEx:[];
  const exClean=s=>String(s||'').trim().replace(/\s+/g,' ').slice(0,60);
  const exUp=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const EX_STOP=['barbell','dumbbell','the','with','seated','standing','machine','cable','and','bar'];
  const exWords=s=>String(s||'').toLowerCase().split(/[^a-z]+/).filter(w=>w.length>=3&&EX_STOP.indexOf(w)<0);
  /* which library lift is the planned one? exact slug first, then the most shared words in the name */
  function exMatch(name){
    const id=slug(name),hit=CUE_LIST.find(r=>slug(r[0])===id);if(hit)return hit;
    const w=exWords(name);let best=null,bs=0;
    CUE_LIST.forEach(r=>{const rw=exWords(r[0]),sc=w.filter(x=>rw.indexOf(x)>=0).length;if(sc>bs){bs=sc;best=r}});
    return best;
  }
  const exMuscle=r=>exWords(r[1]).filter(w=>w.length>=4);
  /* every name we can show for a lift id: the library, names he typed himself, any planned or extra lift */
  function exName(id){
    if(CUES[id])return CUES[id].n;
    const m=(C().exNames||{})[id];if(m)return m;
    for(const k of Object.keys(state.days)){const x=((state.days[k]||{}).extraEx||[]).find(z=>z&&z.id===id);if(x&&x.n)return x.n}
    let nm='';Object.keys(PLAN).forEach(k=>((PLAN[k]&&PLAN[k].ex)||[]).forEach(e=>{if(!nm&&slug(e.n)===id)nm=e.n}));
    return nm;
  }
  state.lib=state.lib||{mode:'add',d:'',planned:''};
  function libSheet(mode,planned){
    const d=state.date,lib=state.lib={mode:mode==='swap'?'swap':'add',d:d,planned:planned||''};
    const pe=lib.mode==='swap'?actPlan(d).ex.find(e=>slug(e.n)===planned):null;
    let rows=CUE_LIST.slice();
    if(pe){
      const m=exMatch(pe.n),mw=m?exMuscle(m):[];
      rows=rows.filter(r=>r!==m&&slug(r[0])!==slug(pe.n));
      if(mw.length){const sh=r=>exMuscle(r).some(w=>mw.indexOf(w)>=0);rows=rows.filter(sh).concat(rows.filter(r=>!sh(r)))}
    }
    const label=lib.mode==='swap'?'Use instead':(d===todayStr()?'Add to today':'Add to '+dlabel(d));
    sheet('<h2>'+(pe?'Swap '+esc(pe.n):'Exercise library')+'</h2><p class="muted" style="font-size:13px;margin:0 0 var(--s3)">'+(pe?'Same muscles first. Tap a lift for its form cues, or use one instead.':CUE_LIST.length+' lifts. Tap a lift for its form cues, or add it to '+(d===todayStr()?'today':esc(dlabel(d)))+'.')+'</p>'+
      '<label class="fld"><span>Search</span><input type="search" id="liblq" placeholder="Name or muscle, e.g. rows or chest" autocomplete="off" aria-label="Search the library"></label>'+
      '<div class="list bd-lib">'+rows.map(r=>{
        const id=slug(r[0]),c=CUES[id];
        return '<div class="li bd-li" data-s="'+esc((r[0]+' '+r[1]).toLowerCase())+'"><div class="row" style="align-items:center;flex-wrap:nowrap"><button class="bd-libbtn" data-act="bodycue" data-id="'+esc(id)+'" aria-expanded="false" style="flex:1;min-width:0"><b>'+esc(r[0])+'</b><span class="muted">'+esc(r[1])+'</span></button><button class="btn sm" data-act="exuse" data-n="'+esc(r[0])+'" aria-label="'+esc(label+': '+r[0])+'">'+esc(label)+'</button></div>'+
          (c?'<div class="cue" data-cue="'+esc(id)+'" hidden><ol>'+c.c.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p><b>Avoid:</b> '+esc(c.x)+'</p></div>':'')+'</div>';
      }).join('')+'</div><p class="muted" id="libnone" style="font-size:13px;margin:var(--s2) 0" hidden>No lift matches. Add your own below.</p>'+
      '<form class="stack" data-form="exown" style="margin-top:var(--s3)" novalidate><label class="fld"><span>Your own exercise</span><input type="text" name="own" maxlength="60" placeholder="A lift that is not in the library" autocomplete="off"></label><div class="row wrap"><button class="btn pri" type="submit">'+(lib.mode==='swap'?'Use instead':'Add')+'</button><button class="btn" type="button" data-act="sheetclose">Close</button></div></form>');
  }
  /* put a lift on a day (extra) or in place of a planned one; one undo restores the old list */
  function exAdd(d,name,replaces){
    name=exClean(name);const id=slug(name);
    if(!id){toast('Type the exercise name first',{noUndo:true});return false}
    const lib=CUE_LIST.find(r=>slug(r[0])===id);if(lib)name=lib[0];
    const prev=exDay(d).slice(),pl=actPlan(d).ex||[];
    const taken=pl.some(e=>slug(e.n)===id&&!prev.some(x=>x.replaces===slug(e.n)))||prev.some(x=>x.id===id);
    if(taken){toast(name+' is already on the list for '+(d===todayStr()?'today':dlabel(d)),{noUndo:true});return false}
    if(!lib&&!CUES[id]&&(C().exNames||{})[id]!==name)saveCfg({exNames:{...(C().exNames||{}),[id]:name}});
    dbSetDay(d,{extraEx:prev.concat([{id,n:name,replaces:replaces||''}])});
    state.exOpen[id]=true;
    toast(replaces?'Swapped for '+name:'Added '+name,{undo:()=>dbSetDay(d,{extraEx:prev})});
    return true;
  }
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="bodylib"],[data-act="exadd"],[data-act="exswap"],[data-act="exuse"],[data-act="exunswap"],[data-act="exremove"],[data-act="bodycue"]');if(!t)return;
    ev.preventDefault();ev.stopPropagation();
    const a=t.dataset.act,d=state.date;
    if(a==='bodylib'||a==='exadd'){libSheet('add');return}
    if(a==='exswap'){libSheet('swap',t.dataset.id);return}
    if(a==='exuse'){const L=state.lib;if(exAdd(L.d||d,t.dataset.n,L.mode==='swap'?L.planned:''))closeSheet();return}
    if(a==='exunswap'||a==='exremove'){
      const prev=exDay(d).slice(),x=prev.find(z=>a==='exremove'?z.id===t.dataset.id:z.replaces===t.dataset.id);if(!x)return;
      const sets=((day(d).lifts||{})[x.id]||[]).slice(),rest=prev.filter(z=>z!==x);
      if(a==='exunswap'){
        /* sets already logged on the replacement stay visible: it becomes an added exercise */
        const next=sets.length?prev.map(z=>z===x?{...z,replaces:''}:z):rest;
        dbSetDay(d,{extraEx:next});
        toast(sets.length?'Swap undone. '+x.n+' stays as an added exercise with your '+sets.length+' set'+(sets.length===1?'':'s')+'.':'Swap undone',{undo:()=>dbSetDay(d,{extraEx:prev})});
      }else{
        dbSetDay(d,sets.length?{extraEx:rest,lifts:{[x.id]:[]}}:{extraEx:rest});
        toast('Removed '+x.n,{undo:()=>dbSetDay(d,sets.length?{extraEx:prev,lifts:{[x.id]:sets}}:{extraEx:prev})});
      }
      return;
    }
    if(a==='bodycue'){
      const box=document.querySelector('#layer [data-cue="'+t.dataset.id+'"]');if(!box)return;
      const open=box.hidden;box.hidden=!open;t.setAttribute('aria-expanded',String(open));
    }
  },true);
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t||t.id!=='liblq')return;
    const q=t.value.trim().toLowerCase();let n=0;
    document.querySelectorAll('#layer .bd-li').forEach(r=>{const ok=!q||r.dataset.s.indexOf(q)>=0;r.style.display=ok?'':'none';if(ok)n++});
    const no=document.getElementById('libnone');if(no)no.hidden=n>0;
  });
  document.addEventListener('submit',ev=>{
    const f=ev.target.closest&&ev.target.closest('form[data-form="exown"]');if(!f)return;
    ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
    const L=state.lib||{};if(exAdd(L.d||state.date,f.elements.own.value,L.mode==='swap'?L.planned:''))closeSheet();
  },true);

  /* the Exercises card: swapped and extra lifts are fed through the same renderer as planned ones (see withExtras),
     then this adds Swap / Remove / Undo swap and the Add button around them */
  function exDecorate(card,d,plan0){
    if(!card)return '';
    const list=exDay(d),pids=(plan0.ex||[]).map(e=>slug(e.n));
    const info={};
    (plan0.ex||[]).forEach(e=>{const p=slug(e.n),r=list.find(x=>x.replaces===p);if(r)info[r.id]={k:'repl',p:p,pn:e.n,n:r.n};else info[p]={k:'plan',p:p}});
    list.forEach(x=>{if(!info[x.id])info[x.id]={k:'extra'}});
    const idOf=el=>{const b=el.matches('[data-act="exopen"]')?el:el.querySelector('[data-act="exopen"]');return b?b.dataset.id:''};
    Array.from(card.querySelectorAll('.exrow,.ex')).forEach(el=>{
      const id=idOf(el),i=info[id];if(!i)return;
      const hide=el.classList.contains('ex')?el.querySelector('[data-act="exopen"][data-v="0"]'):null;
      if(hide&&i.k==='plan')hide.insertAdjacentHTML('beforebegin','<button class="btn sm ghost" data-act="exswap" data-id="'+esc(id)+'" aria-label="Swap '+esc((plan0.ex.find(e=>slug(e.n)===id)||{}).n||id)+'">Swap</button>');
      if(hide&&i.k==='extra')hide.insertAdjacentHTML('beforebegin','<button class="btn sm ghost" data-act="exremove" data-id="'+esc(id)+'" aria-label="Remove '+esc(exName(id)||id)+'">Remove</button>');
      if(i.k==='repl')el.insertAdjacentHTML('beforebegin','<div class="swapnote"><span>'+esc(i.pn)+' → swapped for '+esc(i.n)+'</span><button class="btn sm ghost" data-act="exunswap" data-id="'+esc(i.p)+'">Undo swap</button></div>');
    });
    card.insertAdjacentHTML('beforeend','<div class="row wrap" style="margin-top:12px"><button class="btn" data-act="exadd">+ Add exercise</button></div>');
    return card.outerHTML;
  }
  /* render with today's swaps and extras laid into PLAN for the duration of the call (PLAN itself is never changed for good) */
  function withExtras(d,fn){
    const run=()=>{
      const key=DOW[parse(d).getDay()],orig=PLAN[key],list=exDay(d),oex=orig.ex||[];
      if(!list.length)return fn(orig);
      const ex=oex.map(e=>{const r=list.find(x=>x.replaces===slug(e.n));return r?{...e,n:r.n}:e});
      list.filter(x=>!x.replaces||!oex.some(e=>slug(e.n)===x.replaces)).forEach(x=>ex.push({n:x.n,s:3,r:'8–12',rest:90,rir:'1–2'}));
      PLAN[key]={...orig,ex};
      try{return fn(orig)}finally{PLAN[key]=orig}
    };
    return (window.PROGRAM&&PROGRAM.withDate)?PROGRAM.withDate(d,run):run();
  }
  /* PR card: show the proper exercise name for lifts that are not in the library */
  const prNamed=h=>String(h).replace(/<b>([a-z0-9-]+)<\/b>/g,(m,id)=>{const n=exName(id);return n?'<b>'+esc(n)+'</b>':m});

  /* ---------- Fitbit numbers (synced by the iPhone Shortcut): sleep line, Recovery card ---------- */
  const fitHM=m=>{m=Math.round(+m||0);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' m'};
  /* the shortcut files a night's sleep under the date the night STARTED, so sleep that ended on the morning of d is under d-1 */
  function fitSleep(d){
    const a=+day(addDays(d,-1)).sleepMin;return a>=30?a:null;
  }
  const fitVals=(d,n,k,lo)=>{const o=[];for(let i=0;i<n;i++){const v=+day(addDays(d,-i))[k];if(v>=lo)o.push(v)}return o};
  const fitAvg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  function recoveryCard(d){
    const t0=todayStr();d=d||t0;
    const sl=fitSleep(d),sa=fitAvg(fitVals(addDays(d,-1),7,'sleepMin',30)),h7=fitVals(d,7,'restHR',25),h0=fitAvg(h7);
    const hp=[];for(let i=7;i<14;i++){const v=+day(addDays(d,-i)).restHR;if(v>=25)hp.push(v)}
    const hl=h7.length?+day(addDays(d,-[0,1,2,3,4,5,6].find(i=>+day(addDays(d,-i)).restHR>=25))).restHR:null;
    const stOf=x=>{const v=+day(x).steps;return v>0?Math.round(v):null;},st=stOf(d),sy=stOf(addDays(d,-1)),isT=d===t0;
    const fa=+((day(d).fit||{}).at),upd=isT&&st!=null&&fa>0?'updated '+String(new Date(fa).getHours()).padStart(2,'0')+':'+String(new Date(fa).getMinutes()).padStart(2,'0'):'';
    const stSub=(upd?'<div>'+upd+'</div>':'')+(sy!=null?'<div>Yesterday '+sy.toLocaleString('en-IN')+'</div>':'');
    const ak=[0,1].map(i=>+day(addDays(d,-i)).activeKcal).find(v=>v>0)||null;
    let any=sl!=null||hl!=null||!!ak||st!=null||sy!=null;
    if(!any)for(let i=0;i<60&&!any;i++){const x=day(addDays(t0,-i));any=+x.sleepMin>=30||+x.restHR>=25||+x.activeKcal>0}
    if(!any)return '';
    const hp0=fitAvg(hp),dl=(h0!=null&&hp0!=null)?Math.round(h0-hp0):null;
    const trend=dl==null?'':dl===0?'Steady against the week before':(dl<0?'Down ':'Up ')+Math.abs(dl)+' bpm on the week before';
    const cell=(l,v,sub)=>'<div><div class="lbl">'+l+'</div><div class="mono" style="font-size:20px;font-weight:600">'+v+'</div><div class="faint" style="font-size:12px">'+sub+'</div></div>';
    return '<section class="card" data-bd="recovery"><h2>Recovery<small>from your Fitbit</small></h2><div class="fgrid rgrid">'+
      cell(isT?'Steps today':'Steps',st!=null?st.toLocaleString('en-IN'):'–',stSub)+cell('Sleep last night',sl!=null?fitHM(sl):'–','')+cell('7-day sleep average',sa!=null?fitHM(sa):'–','')+
      cell('Resting heart rate',hl!=null?hl+' bpm':'–',esc(trend))+cell('Active energy',ak?Math.round(ak).toLocaleString('en-IN')+' kcal':'–','')+'</div></section>';
  }
  window.FIT={sleep:fitSleep,hm:fitHM,sleepLine:d=>{const m=fitSleep(d);return m!=null?'<p class="muted" data-td="sleepline" style="font-size:13px;margin:var(--s2) 0 0">Sleep '+fitHM(m)+'</p>':''}};

  /* ---------- "Did something else": activities that stand in for (or add to) the planned workout ---------- */
  const ACT_CHIPS=['Run','Walk','Swim','Cycle','Football','Pickleball','Badminton','Yoga','Home workout'];
  const ACT_MET={run:9.8,walk:3.5,swim:6,cycle:7.5,football:7,pickleball:4.5,badminton:5.5,yoga:2.5,'home workout':5};
  const ACT_INT={easy:.8,moderate:1,hard:1.2};
  const ACT_LV=['Easy','Moderate','Hard'];
  const actEq=(a,b)=>String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
  const actUp=s=>{s=String(s||'').trim().replace(/\s+/g,' ');return s.charAt(0).toUpperCase()+s.slice(1)};
  function actNames(){const o=ACT_CHIPS.slice();(C().activities||[]).forEach(n=>{if(n&&!o.some(x=>actEq(x,n)))o.push(String(n))});return o}
  function actWeight(){let w=0;try{const l=lastWeight();w=l?+l.w:0}catch(e){}return w>0?w:(+C().startWeight||70)}
  function actEstimate(name,min,inten){
    const m=ACT_MET[String(name||'').trim().toLowerCase()]||5,f=ACT_INT[String(inten||'moderate').toLowerCase()]||1;
    return Math.round(m*f*actWeight()*(+min||0)/60);
  }
  function actPlan(d){let pl=null;const k=DOW[parse(d).getDay()];try{pl=(window.PROGRAM&&PROGRAM.withDate)?PROGRAM.withDate(d,()=>PLAN[k]):PLAN[k]}catch(e){pl=PLAN[k]}return pl||PLAN[k]}
  const actList=d=>entriesOn(d,'activity').sort((a,b)=>(a.ts||0)-(b.ts||0));
  function actTotals(d){const L=actList(d);return {n:L.length,min:sum(L,e=>+e.min||0),sec:sum(L,actSec),km:sum(L,e=>+e.km||0),kcal:sum(L,e=>+e.kcal||0)}}
  const actSec=e=>e&&e.sec>=0&&e.sec!=null&&e.sec!==''?Math.round(+e.sec):Math.round((+(e&&e.min)||0)*60);
  function actDur(sec){
    sec=Math.round(+sec||0);const m=Math.floor(sec/60),r=sec%60;
    if(m>=60)return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';
    return r?m+':'+String(r).padStart(2,'0'):m+' min';
  }
  function actLong(sec){
    sec=Math.round(+sec||0);const m=Math.floor(sec/60),r=sec%60;
    return m?m+' min'+(r?' '+r+' s':''):r+' s';
  }
  function actPace(sec,km){if(!(sec>0&&km>0))return '';const p=Math.round(sec/km);return Math.floor(p/60)+':'+String(p%60).padStart(2,'0')+' /km'}
  function actText(e){const pc=actPace(actSec(e),+e.km);return esc(e.name)+' · '+actDur(actSec(e))+(+e.km>0?' · '+(+e.km)+' km':'')+(pc?' · '+pc:'')}
  function actAdd(d,o,extra){
    const pl=actPlan(d),rest=pl.name==='Rest',gym=!!(day(d).habits||{}).gym,tick=!rest&&!gym;
    const e={type:'activity',date:d,name:o.name,min:o.min,sec:o.sec};
    if(o.km>0)e.km=o.km;if(o.intensity)e.intensity=o.intensity;if(o.note)e.note=o.note;
    if(o.kcal>0)e.kcal=o.kcal;else{e.kcal=actEstimate(o.name,o.min,o.intensity);e.kcalEst=true}
    if(!rest&&!extra&&!gym&&!actList(d).length)e.replaces=pl.name;
    if(tick){e.tick=true;dbSetDay(d,{habits:{gym:true}})}
    return addEntry(e);
  }
  function actUndo(id){
    const e=state.entries.find(x=>x.id===id);if(!e)return;
    delEntry(id);
    if(e.tick&&!actList(e.date).some(x=>x.tick))dbSetDay(e.date,{habits:{gym:false}});
  }
  function actSwaps(ds){
    const L=[];ds.forEach(d=>actList(d).forEach(e=>{if(e.replaces)L.push(e.name)}));
    const u=[];L.forEach(n=>{if(!u.some(x=>actEq(x,n)))u.push(n)});
    return L.length?L.length+(L.length===1?' swap':' swaps')+' this week: '+u.join(', '):'';
  }
  window.ACT={dur:actDur,pace:actPace,estimate:actEstimate,list:actList,totals:actTotals,swaps:actSwaps,names:actNames};

  function swapCard(d,plan,rest){
    const L=actList(d),tt=actTotals(d);
    const btn=(a,l,cls,x)=>'<button class="btn '+(cls||'')+'" data-act="'+a+'"'+(x||'')+'>'+l+'</button>';
    let o='<section class="card act-card" data-act-card="1">';
    if(!L.length){
      if(rest)return o+'<h2>Rest day</h2><p class="muted" style="margin:0 0 12px;font-size:14px">Did something anyway? A walk, a swim, a game. Log it here.</p><div class="row wrap">'+btn('actswap','Add an activity','',' data-extra="1"')+'</div></section>';
      return o+'<h2>'+esc(plan.name)+'<small>planned for '+(d===todayStr()?'today':esc(dlabel(d)))+'</small></h2><div class="row wrap">'+btn('actlog','Log today’s workout','pri')+btn('actswap','Did something else')+'</div></section>';
    }
    o+='<h2>'+(rest?'Rest day':esc(plan.name))+'<small>'+(L.some(e=>e.replaces)?'swapped':'activity')+'</small></h2><div class="list">';
    L.forEach(e=>{
      const t=(e.replaces?esc(e.replaces)+' → swapped for '+actText(e):'Extra · '+actText(e))+(e.src==='fitbit'?' <span class="pill" data-tag="fitbit" style="margin-left:6px;padding:2px 8px">Fitbit</span>':'');
      o+='<div class="li" style="display:block"><div style="font-weight:600;overflow-wrap:anywhere">'+t+'</div>'+
        '<div class="muted" style="font-size:12px;margin:2px 0 8px">'+(e.kcal?(e.kcalEst?'about ':'')+Math.round(e.kcal)+' kcal':'')+(e.intensity?(e.kcal?' · ':'')+esc(e.intensity):'')+(e.note?' · '+esc(e.note):'')+'</div>'+
        '<div class="row wrap">'+btn('actedit','Edit','sm',' data-id="'+esc(e.id)+'"')+btn('actundo','Undo','sm',' data-id="'+esc(e.id)+'"')+'</div></div>';
    });
    o+='</div><div class="row wrap" style="margin-top:12px">'+btn('actswap','Add another activity','',' data-extra="1"')+'</div>'+
      '<p class="muted" style="font-size:12px;margin:10px 0 0">Activities today: '+actLong(tt.sec)+(tt.kcal?' · about '+Math.round(tt.kcal)+' kcal':'')+'</p></section>';
    return o;
  }
  function actSheet(d,e,extra){
    const names=actNames(),sel=e?e.name:'',inList=names.some(n=>actEq(n,sel)),pl=actPlan(d);
    const chip=(n)=>'<button type="button" class="chip" data-act="actchip" data-n="'+esc(n)+'" aria-pressed="'+(actEq(n,sel))+'">'+esc(n)+'</button>';
    const lv=e&&e.intensity||'';
    sheet('<h2>'+(e?'Edit activity':'Did something else')+'</h2><p class="muted" style="font-size:13px;margin:0 0 var(--s3)">'+esc(dlabel(d))+(!e&&pl.name!=='Rest'&&!extra?' · replaces '+esc(pl.name):'')+'</p>'+
      '<form class="stack" data-form="actsave" data-id="'+esc(e?e.id:'')+'" data-extra="'+(extra?1:'')+'" novalidate>'+
      '<input type="hidden" name="chip" value="'+(inList?esc(sel):'')+'"><input type="hidden" name="lv" value="'+esc(lv)+'">'+
      '<div class="lbl">Activity</div><div class="chips" role="group" aria-label="Activity">'+names.map(chip).join('')+'</div>'+
      '<label class="fld"><span>Other</span><input type="text" name="other" maxlength="40" placeholder="Anything else, e.g. Rowing" autocomplete="off" value="'+esc(inList?'':sel)+'"></label>'+
      '<div class="fgrid"><label class="fld"><span>Min</span><input type="number" name="min" inputmode="numeric" min="0" max="1440" value="'+(e?Math.floor(actSec(e)/60):'')+'"></label>'+
      '<label class="fld"><span>Sec</span><input type="number" name="sec" inputmode="numeric" min="0" max="59" value="'+(e?actSec(e)%60:'')+'"></label></div>'+
      '<div class="fgrid"><label class="fld"><span>Distance (km)</span><input type="number" name="km" inputmode="decimal" step="0.1" min="0" value="'+(e&&e.km?+e.km:'')+'"></label></div>'+
      '<p class="muted" id="actpace" style="font-size:13px;margin:-4px 0 0" aria-live="polite"></p>'+
      '<div class="lbl">Intensity (optional)</div><div class="chips" role="group" aria-label="Intensity">'+ACT_LV.map(l=>'<button type="button" class="chip" data-act="actint" data-l="'+l+'" aria-pressed="'+actEq(l,lv)+'">'+l+'</button>').join('')+'</div>'+
      '<label class="fld"><span>Calories (optional)</span><input type="number" name="kcal" inputmode="numeric" min="0" max="10000" value="'+(e&&e.kcal&&!e.kcalEst?Math.round(e.kcal):'')+'"></label>'+
      '<p class="muted" id="actest" style="font-size:13px;margin:-4px 0 0" aria-live="polite"></p>'+
      '<label class="fld"><span>Note (optional)</span><input type="text" name="note" maxlength="120" value="'+esc(e&&e.note||'')+'"></label>'+
      '<div class="row"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
    actEstUpdate();
  }
  function actFormVals(f){
    const g=n=>{const el=f.elements[n];return el?String(el.value||'').trim():''};
    const mi=Math.round(+g('min')||0),sc=Math.round(+g('sec')||0),sec=mi*60+sc;
    return {name:actUp(g('other')||g('chip')),sec,secPart:sc,min:Math.round(sec/60*100)/100,km:+g('km')||0,intensity:g('lv'),kcal:Math.round(+g('kcal')||0),note:g('note')};
  }
  function actEstUpdate(){
    const f=document.querySelector('#layer form[data-form="actsave"]'),el=document.getElementById('actest');if(!f||!el)return;
    const v=actFormVals(f);
    const pe=document.getElementById('actpace'),pc=actPace(v.sec,v.km);if(pe)pe.textContent=pc?'Pace '+pc:'';
    el.textContent=(!v.kcal&&v.name&&v.min>0)?'about '+actEstimate(v.name,v.min,v.intensity)+' kcal (estimated from your weight)':'';
  }
  document.addEventListener('input',ev=>{
    const f=ev.target&&ev.target.closest&&ev.target.closest('form[data-form="actsave"]');if(!f)return;
    if(ev.target.name==='other'&&ev.target.value.trim()){f.elements.chip.value='';f.querySelectorAll('[data-act="actchip"]').forEach(b=>b.setAttribute('aria-pressed','false'))}
    actEstUpdate();
  });
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="actswap"],[data-act="actlog"],[data-act="actchip"],[data-act="actint"],[data-act="actedit"],[data-act="actundo"]');if(!t)return;
    ev.preventDefault();ev.stopPropagation();
    const a=t.dataset.act,d=state.date;
    if(a==='actswap'){actSheet(d,null,!!t.dataset.extra);return}
    if(a==='actlog'){
      const h=Array.from(document.querySelectorAll('#app section.card h2')).find(x=>/^(Exercises|Cardio log)/.test(x.textContent.trim()));
      if(h)h.scrollIntoView({behavior:'smooth',block:'start'});else toast('Mark the session done above when you finish');return;
    }
    if(a==='actedit'){const e=state.entries.find(x=>x.id===t.dataset.id);if(e)actSheet(e.date,e,!e.replaces);return}
    if(a==='actundo'){const e=state.entries.find(x=>x.id===t.dataset.id);actUndo(t.dataset.id);toast(e?e.name+' removed':'Removed');return}
    const f=t.closest('form');if(!f)return;
    if(a==='actchip'){
      f.elements.chip.value=t.dataset.n;f.elements.other.value='';
      f.querySelectorAll('[data-act="actchip"]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));
    }else{
      const on=t.getAttribute('aria-pressed')!=='true';f.elements.lv.value=on?t.dataset.l:'';
      f.querySelectorAll('[data-act="actint"]').forEach(b=>b.setAttribute('aria-pressed',String(on&&b===t)));
    }
    actEstUpdate();
  },true);
  document.addEventListener('submit',ev=>{
    const f=ev.target.closest&&ev.target.closest('form[data-form="actsave"]');if(!f)return;
    ev.preventDefault();ev.stopPropagation();
    const v=actFormVals(f),d=state.date,id=f.dataset.id;
    if(!v.name){toast('Pick an activity or type one');return}
    if(v.secPart<0||v.secPart>59){toast('Seconds must be 0 to 59');return}
    if(!(v.sec>=30&&v.min<=1440)){toast('How long did it take?');return}
    const list=C().activities||[];
    if(!ACT_CHIPS.some(n=>actEq(n,v.name))&&!list.some(n=>actEq(n,v.name)))saveCfg({activities:list.concat([v.name]).slice(-30)});
    if(id){
      const e=state.entries.find(x=>x.id===id);
      if(e)updateEntry(id,{name:v.name,min:v.min,sec:v.sec,km:v.km>0?v.km:null,intensity:v.intensity||null,note:v.note||null,
        kcal:v.kcal>0?v.kcal:actEstimate(v.name,v.min,v.intensity),kcalEst:v.kcal>0?null:true});
      toast('Activity updated');
    }else{
      actAdd(d,v,!!f.dataset.extra);
      toast(v.name+' saved');
    }
    closeSheet();render();
  },true);

  /* ---------- Train ---------- */
  function newTrain(){return withExtras(state.date,newTrain0)}
  function newTrain0(plan0){
    const d=state.date,cfg=C(),prog=!!(window.PROGRAM&&PROGRAM.on(d)),wk=prog?PROGRAM.week(d):clamp(weekIndex(d),1,cfg.planWeeks),dowN=parse(d).getDay(),plan=PLAN[DOW[dowN]],dd=day(d);
    const t=document.createElement('template');t.innerHTML=oldTrain();
    const root=t.content,html=el=>el?el.outerHTML:'';
    const rest=plan.name==='Rest';
    let planned=0;(plan.ex||[]).forEach(e=>{planned+=prog?e.s:wk===4?Math.max(1,Math.round(e.s*.6)):(wk>=5&&wk<=7&&e.p?e.s+1:e.s)});
    let logged=0;Object.values(dd.lifts||{}).forEach(a=>{logged+=(a||[]).length});
    const rir=prog?PROGRAM.rir(wk):RIR[wk-1],gymDone=!!(dd.habits||{}).gym;
    let sub;
    if(rest)sub='No lifting today. Hit your steps and recover.';
    else if(!(plan.ex||[]).length)sub=plan.cardio||'Cardio day.';
    else if(prog)sub=PROGRAM.effort(wk)+' '+PROGRAM.doubleProgression;
    else sub='Stop with '+rir+' reps in reserve on working sets.'+(wk===4?' Deload week: fewer sets, keep the weights.':'')+(wk>=5&&wk<=7?' Priority lifts get one extra set.':'')+(wk===8?' Test week: set rep records, then take final measurements.':'');
    const chips=[{text:rest?'Rest':plan.min+' min',tone:'acc'}];
    if(d!==todayStr())chips.push(dlabel(d));
    if(gymDone&&!rest)chips.push({text:'Session done',tone:'good'});
    const hero=secHero({scene:'gym',eyebrow:'Train · '+(prog?(wk===PROGRAM.maintWeek?'Maintenance week':'Week '+wk+(wk<=PROGRAM.weeks?' of '+PROGRAM.weeks:'')):'Week '+wk+' of '+cfg.planWeeks),title:rest?'Rest day':plan.name,
      number:planned>0?String(logged):'',unit:planned>0?'of '+planned+' sets':'',sub:sub,chips:chips,
      actions:rest?[]:['<button class="btn '+(gymDone?'':'pri')+'" data-act="habit" data-key="gym">'+(gymDone?'Session marked done':'Mark session done')+'</button>']});
    /* deload card is a plain card here: the hero above is the only hero */
    const notes=Array.from(root.querySelectorAll('section.card')).filter(s=>{const h=s.querySelector('h2');return h&&/^(Deload week|Stalled for)/.test(h.textContent.trim())})
      .map(s=>html(s).replace('class="card hero"','class="card"')).join('');
    const wkEl=root.querySelector('.week'),wkNote=weekDots(wkEl),week=html(wkEl)+wkNote;
    const restBar=html(root.querySelector('.restbar'));
    const ex=exDecorate(part(root,'section.card','Exercises'),d,plan0);
    let cardio=html(part(root,'section.card','Cardio log'));
    if(cardio&&plan.cardio)cardio=cardio.replace('</h2>','</h2><p style="margin:0 0 12px;font-size:14px">'+esc(plan.cardio)+'</p>');
    const at=actTotals(d);
    if(cardio&&at.n)cardio=cardio.replace('</h2>','</h2><p class="muted" style="margin:0 0 12px;font-size:13px">Plus '+at.min+' min from activities'+(at.kcal?' (about '+Math.round(at.kcal)+' kcal)':'')+'. Cardio total '+((+dd.cardioMin||0)+at.min)+' min.</p>');
    return hero+seg('train')+dateNav()+swapCard(d,plan,rest)+notes+recoveryCard(d)+'<div class="card" style="margin-top:14px">'+week+'</div>'+restBar+
      '<div class="grid w2"><div class="col">'+ex+cardio+'</div><div class="col">'+quiet(prNamed(prCard()))+quiet(libCard2())+'</div></div>';
  }

  /* ---------- Max: the meal agent (Gemini via the Supabase "max" function). Nothing is saved without a tap. ---------- */
  const mxNew=()=>({busy:false,text:'',items:null,note:'',saveName:'',question:null,msg:'',later:false,asked:'',answers:[],saveOpen:false});
  state.mx=state.mx||mxNew();
  const mxNum=v=>{const x=typeof v==='number'?v:parseFloat(v);return isFinite(x)?x:NaN};
  const mxR=(v,k)=>Math.round(v*k)/k;
  /* Max only names the food and counts portions. The numbers for anything in the food table come from the table, worked out here,
     so the same food always costs the same. These rows cover food he logs that the shared table lacks. */
  const MX_ROWS=[
    ['Phulka plain','roti, chapati, phulka, mess roti: use this unless he says big or restaurant','1 small (about 25 g atta, no ghee)',85,3,17,0.5],
    ['Phulka with ghee','ghee roti, ghee chapati, ghee phulka','1 small (about 25 g atta, half tsp ghee)',105,3,17,2.8],
    ['Large roti','big or restaurant roti','1 large (about 40 g, no ghee)',118,3.6,22,1.8],
    ['Large roti with ghee','big ghee roti','1 large (about 45 g, 1 tsp ghee)',160,3.6,22,6.3],
    ['Small puri','poori, puris, mess puri','1 small (about 20 g, deep fried)',70,1.3,8.5,3.5],
    ['Dry veg sabzi, mess','cabbage, beans, drumstick, lauki, onion sabzi','1 katori (150 g, with oil)',125,3,12,7],
    ['Peas sabzi','matar sabzi','1 katori (150 g)',150,7,19,5],
    ['Oily seasoned rice','lemon rice, tadka rice, podi rice','1 katori (150 g, 1.5 tsp oil)',260,4.5,43,7.8],
    ['Podi dosa','ghee podi dosa','1 medium (about 95 g)',195,4,27,8],
    ['Malabar parotta','parotta, porotta','1 piece (about 80 g)',265,5,35,11.5],
    ['Veg kurma','korma, salna','1 small bowl (100 g)',110,2.5,8,7.5],
    ['Mirchi bajji','chilli bajji','1 piece (about 55 g, deep fried)',125,2.5,13,7],
    ['Punugulu','punugu','5 pieces (about 80 g, deep fried)',210,4.5,26,9.5],
    ['Mysore bonda','mysore vada, mysore bajji','1 piece (about 50 g, deep fried)',150,3,18,7.2],
    ['Papad','appalam, papadum, roasted papad','1 piece (about 12 g, roasted)',38,2.5,6.5,0.3],
    ['Khichia with ghee','khichiya papad','1 piece with 1 tsp ghee',115,1.5,16,5.2],
    ['Veg frankie','veg roll, kathi roll veg','1 roll (about 160 g)',345,7.5,48,13.5],
    ['White sauce pasta','alfredo, spaghetti','1 bowl (200 g)',375,10,48,16],
    ['Carrot','gajar','1 medium (60 g, raw)',25,0.6,5.8,0.1],
    ['Cucumber','kheera','1 medium (200 g, raw)',30,1.3,7.2,0.2],
    ['Pear','nashpati','1 medium (170 g)',97,0.6,26,0.2],
    ['Guava','amrud','1 medium (100 g)',68,2.6,14.3,1],
    ['Thai guava','large guava','1 large (350 g)',200,5,46,1.8],
    ['Pomegranate','anar','100 g arils',83,1.7,18.7,1.2],
    ['Sweet corn boiled','bhutta, corn','1 cup (160 g)',150,5.5,33,2.2],
    ['Sweet potato','shakarkandi','100 g boiled',80,1.4,18.5,0.1]
  ];
  const MX_HIDE=['Roti / chapati plain','Roti with ghee'];   // the same food as Large roti: one name each, so "2 rotis" can only mean one thing
  const mxRows=()=>MX_ROWS.concat(REF.filter(r=>!MX_HIDE.includes(r[0])));
  /* one rule for Max and for the Wispr logger: a table food costs what the table says, times the count, unless the count is plainly wrong */
  function mxFromTable(ref,qty,est){
    const r=mxRow(ref),q=mxNum(qty);if(!r||!(q>0&&q<=30))return null;const kr=r[3]*q;
    if(est>0&&(kr/est>2.5||kr/est<.4))return null;
    return {ref:r[0],kcal:Math.round(kr),p:mxR(r[4]*q,10),c:mxR(r[5]*q,10),f:mxR(r[6]*q,10)};
  }
  window.foodFromTable=mxFromTable;window.foodTableRows=()=>mxRows();
  const mxRow=n=>{n=String(n||'').trim().toLowerCase();return n?mxRows().find(r=>r[0].toLowerCase()===n):null};
  const MX_CAP=19400;   // the max function cuts the prompt at 20,000 characters, so the table goes last and is trimmed to fit
  function mxTable(used){
    let o='\n\nFOOD TABLE. One line per food: exact name | other names | one portion | kcal in one portion.\n';
    for(const r of mxRows()){const l=r[0]+' | '+r[1]+' | '+r[2]+' | '+r[3]+'\n';if(used+o.length+l.length>MX_CAP)break;o+=l}
    return o;
  }
  const MX_REF_RULE='If a food matches a line of the FOOD TABLE at the end (by name, other name or plain meaning), set "ref" to that line\'s exact name and "qty" to how many of its portions he ate as a number (3 rotis = 3, half a katori = 0.5, 200 g of a 100 g line = 2); the app works out the calories from them. Do not use a table line for a different food, a branded product whose label you know, or a clearly different recipe: then leave "ref" empty and estimate. ';
  function maxPrompt2(text,answers,nph){
    const p=maxBase(text,answers,nph);return p+mxTable(p.length);
  }
  function maxBase(text,answers,nph){
    const now=new Date(),d=state.date,usual=(C().mealTpl||[]),seen={},recent=[];
    state.entries.filter(e=>e.type==='meal'&&e.name).sort((a,b)=>(b.ts||0)-(a.ts||0)).forEach(e=>{
      const k=String(e.name).toLowerCase();if(seen[k]||recent.length>=20)return;seen[k]=1;
      recent.push(e.name+(e.portion?' ('+e.portion+')':'')+': '+Math.round(e.kcal||0)+' kcal, P '+mxR(+e.p||0,10)+', C '+mxR(+e.c||0,10)+', F '+mxR(+e.f||0,10));
    });
    const ut=usual.map(t=>t.name+' (total '+Math.round(sum(t.items,i=>+i.kcal||0))+' kcal, P '+mxR(sum(t.items,i=>+i.p||0),10)+', C '+mxR(sum(t.items,i=>+i.c||0),10)+', F '+mxR(sum(t.items,i=>+i.f||0),10)+') = '+t.items.map(i=>i.name+(i.portion?' ('+i.portion+')':'')+' '+Math.round(+i.kcal||0)+' kcal P'+mxR(+i.p||0,10)+' C'+mxR(+i.c||0,10)+' F'+mxR(+i.f||0,10)).join('; '));
    return 'You are Max, a meal-logging agent inside a personal tracker. The user is Pratham, an Indian vegetarian (dairy yes, no eggs) who eats college hostel mess food and home food. Work out what he ate and give realistic numbers per Indian portion: 1 roti is about 25 to 30 g atta, 1 katori is about 150 ml, mess sabzi has oil. Today is '+todayStr()+(d!==todayStr()?' and he is logging for '+d:'')+', the time is '+pad(now.getHours())+':'+pad(now.getMinutes())+'.\n\n'+
      'His usual meals (when he says "my usual breakfast" or similar, use exactly these items and numbers):\n'+(ut.length?ut.join('\n'):'(none saved yet)')+'\n\n'+
      'His recently logged meals (use these numbers only for a food that is NOT in the FOOD TABLE, scaled to the portion he ate now):\n'+(recent.length?recent.join('\n'):'(none yet)')+'\n\n'+
      (nph?'He attached '+nph+' photo'+(nph===1?'':'s')+' of the plate. Use them together with the text.\n\n':'')+
      'What he says he ate: '+(text||'(see the photo)')+'\n'+(answers&&answers.length?'Earlier clarification: '+answers.map(a=>'You asked "'+a.q+'" and he answered "'+a.a+'".').join(' ')+'\n':'')+'\n'+
      'Reply with strict JSON only, in this shape: {"items":[{"name":"","portion":"","ref":"","qty":0,"kcal":0,"p":0,"c":0,"f":0}],"note":"one short line","save_name":"suggested usual-meal name or empty","question":null}\n'+
      'Rules: one item per food or drink. '+MX_REF_RULE+'If he names one of his usual meals (for example "overnight oats"), return it as ONE item with that usual meal\'s exact name, portion "usual" and its total kcal, p, c and f (shown in brackets above), not its separate ingredients. "portion" says the portion you assumed, in plain words. kcal is a number rounded to 5; p, c and f are grams rounded to 1 decimal. Ask a question ONLY if a portion is truly unknowable and would change the calories by more than 30 percent; then set "question":{"text":"short question","options":["up to 4 short answers"]}, otherwise estimate the typical portion and state the assumption in "portion". Never refuse. If the text is not about food, return "items":[] and say so in "note".';
  }
  function mxClean(r){
    const arr=Array.isArray(r&&r.items)?r.items:[],items=[];
    arr.forEach(it=>{
      const name=String(it&&it.name||'').trim().slice(0,120),k=mxNum(it&&it.kcal);
      if(!name||!(k>=0&&k<=3000))return;
      const g=v=>{const x=mxNum(v);return x>=0&&x<=1000?mxR(x,10):0};
      const o={name,portion:String(it.portion||'').trim().slice(0,80),kcal:Math.round(k),p:g(it.p),c:g(it.c),f:g(it.f)};
      const tb=mxFromTable(it.ref,it.qty,k);if(tb)Object.assign(o,tb);
      /* an estimate must add up: protein and carbs are 4 kcal a gram, fat 9. If its own grams come to clearly more, the calories were too low */
      else{const own=4*o.p+4*o.c+9*o.f;if(own>k*1.2&&own-k>25&&own<=3000)o.kcal=Math.round(own/5)*5}
      items.push(o);
    });
    let q=null;
    if(r&&r.question&&typeof r.question==='object'){
      const t=String(r.question.text||'').trim().slice(0,200),o=(Array.isArray(r.question.options)?r.question.options:[]).map(x=>String(x||'').trim().slice(0,60)).filter(Boolean).slice(0,4);
      if(t&&o.length)q={text:t,options:o};
    }
    return {items,note:String(r&&r.note||'').trim().slice(0,240),saveName:String(r&&r.save_name||'').trim().slice(0,60),question:q};
  }
  function mxErr(err){
    const s=err&&err.status,m=String(err&&err.message||'');
    if(s===503)return "Max isn't switched on yet. Add the free Gemini key in Supabase (see setup).";
    if(s===429)return 'Max is busy (free limit reached). Try again in a minute.';
    if(s===401||/not signed in/i.test(m))return 'Sign in to cloud sync (Settings) to use Max.';
    if(err instanceof TypeError||/failed to fetch|network/i.test(m))return 'Max needs the internet. Try again when you are online.';
    return 'Max could not answer that. Try again, or add a little more detail.';
  }
  /* Max is down or busy (429, 5xx other than 503, or no network): the text can be saved for later. Not for signed-out (401) or switched-off (503). */
  function mxDown(err){
    const s=err&&err.status,m=String(err&&err.message||'');
    if(s===401||s===503||/not signed in/i.test(m))return false;
    if(s===429||(s>=500&&s<600))return true;
    return err instanceof TypeError||/failed to fetch|network/i.test(m);
  }
  window.bodyMax={clean:mxClean,fresh:mxNew,prompt:maxPrompt2,down:mxDown};   // read-only helpers for checks
  async function askMax(text,answers){
    const e=state.mx;if(e.busy)return;
    const ph=state.photos.files.slice();
    if(!String(text).trim()&&!ph.length){e.msg='Tell Max what you ate first.';render();return}
    if(!state.sampleFn){e.msg='Sign in to cloud sync (Settings) to use Max.';render();return}
    e.busy=true;e.msg='';e.later=false;e.items=null;e.question=null;e.note='';e.saveOpen=false;e.text=text;e.asked=text;e.answers=answers||[];render();
    try{
      const r=await state.sampleFn.json(maxPrompt2(text,e.answers,ph.length),ph.length?{images:ph}:{});
      const c=mxClean(r);
      if(c.question&&!c.items.length){e.question=c.question}
      else if(!c.items.length){e.msg=c.note||'Max did not find any food in that. Try describing the meal.'}
      else{e.items=c.items;e.note=c.note;e.saveName=c.saveName||c.items[0].name}
    }catch(err){e.msg=mxErr(err);e.later=mxDown(err)&&!!String(text).trim()}
    e.busy=false;render();
  }
  const mxTot=its=>its.reduce((a,i)=>({k:a.k+(mxNum(i.kcal)||0),p:a.p+(mxNum(i.p)||0),c:a.c+(mxNum(i.c)||0),f:a.f+(mxNum(i.f)||0)}),{k:0,p:0,c:0,f:0});
  const mxTotTxt=t=>Math.round(t.k)+' kcal · P '+Math.round(t.p)+' · C '+Math.round(t.c)+' · F '+Math.round(t.f);
  const mxDup=i=>{const k=String(i.name).trim().toLowerCase();return entriesOn(state.date,'meal').some(e=>String(e.name||'').trim().toLowerCase()===k)};
  function maxCard(){
    const e=state.mx,ai=!!state.sampleFn;
    let o='<section class="card" data-max><h2>Max<small>your meal agent</small></h2>';
    o+='<form class="stack" data-form="mxask"><label class="fld"><textarea id="mxtext" name="text" aria-label="Tell Max what you ate" placeholder="Tell Max what you ate: 2 rotis, dal, paneer sabzi, a glass of lassi" style="min-height:76px"'+(e.busy?' disabled':'')+'>'+esc(e.text||'')+'</textarea></label>'+(ai?photoUi():'')+
      '<div class="row wrap"><button class="btn pri" type="submit"'+(e.busy?' disabled':'')+'>'+(e.busy?'Max is thinking…':'Ask Max')+'</button>'+((e.items||e.question||e.msg)&&!e.busy?'<button class="btn ghost" type="button" data-act="mxclear">Clear</button>':'')+'</div></form>';
    if(e.msg)o+='<p role="status" style="color:var(--warn);font-size:13px;margin:12px 0 0">'+esc(e.msg)+'</p>';
    if(e.later&&!e.busy)o+='<div class="row wrap" style="margin-top:8px"><button class="btn pri" type="button" data-act="mxqsave">Save for later</button></div><p class="muted" style="font-size:12px;margin:6px 0 0">Your words are kept. Max will estimate it when he is back, and you tap to confirm.</p>';
    if(e.question){
      o+='<div class="sep"></div><p style="margin:0 0 8px"><b>'+esc(e.question.text)+'</b></p><div class="chips">'+e.question.options.map((x,i)=>'<button class="chip" type="button" data-act="mxopt" data-i="'+i+'">'+esc(x)+'</button>').join('')+'</div>';
    }
    if(e.items){
      const t=mxTot(e.items),num=(nm,v,step,lab)=>'<label class="fld"><span>'+lab+'</span><input type="number" step="'+step+'" min="0" name="'+nm+'" value="'+esc(v)+'" inputmode="decimal"></label>';
      o+='<div class="sep"></div><div class="row sp wrap"><span class="lbl">Max says</span><span class="mono" id="mxtot" style="font-size:13px">'+mxTotTxt(t)+'</span></div>'+(e.note?'<p class="muted" style="font-size:13px;margin:8px 0 0">'+esc(e.note)+'</p>':'')+
        '<form data-form="mxlog" class="stack" style="margin-top:12px">'+e.items.map((i,n)=>'<div class="pend" data-mxrow="'+n+'"><input type="text" name="n'+n+'" value="'+esc(i.name)+'" aria-label="Item name"><input type="text" name="q'+n+'" value="'+esc(i.portion)+'" aria-label="Portion" placeholder="Portion"><p class="muted mx-basis" style="font-size:12px;margin:0">'+(i.ref?'From your food table: '+esc(i.ref):'Max’s estimate')+(mxDup(i)?'<br><b style="color:var(--warn)">Already logged on this day. Log it only if you had it again.</b>':'')+'</p><div class="fgrid" style="grid-template-columns:repeat(4,1fr)">'+num('k'+n,i.kcal,1,'kcal')+num('p'+n,i.p,0.1,'P g')+num('c'+n,i.c,0.1,'C g')+num('f'+n,i.f,0.1,'F g')+'</div></div>').join('')+
        (e.saveOpen?'<label class="fld"><span>Name for your usual meal</span><input type="text" name="sname" value="'+esc(e.saveName)+'" maxlength="60"></label><div class="row wrap"><button class="btn pri" type="submit" data-save="1">Log + save</button><button class="btn ghost" type="button" data-act="mxsavecancel">Back</button></div>'
          :'<div class="row wrap"><button class="btn pri" type="submit">Log to '+esc(dlabel(state.date))+'</button><button class="btn" type="button" data-act="mxsaveopen">Log + save as usual</button></div>')+'</form>';
    }
    return o+'</section>';
  }

  /* ---------- My usual meals: big one-tap rows. A usual meal is logged as ONE meal entry. ---------- */
  const tplSum=t=>({k:sum(t.items,i=>+i.kcal||0),p:sum(t.items,i=>+i.p||0),c:sum(t.items,i=>+i.c||0),f:sum(t.items,i=>+i.f||0)});
  const r1=v=>Math.round(v*10)/10;
  function tplEntry(t,d){
    const s=tplSum(t),its=t.items||[];
    return {type:'meal',name:t.name,portion:its.map(i=>i.name+(i.portion?' ('+i.portion+')':'')).join(' · ').slice(0,160),kcal:Math.round(s.k),p:r1(s.p),c:r1(s.c),f:r1(s.f),tpl:t.id,date:d};
  }
  function usualCard(){
    const L=C().mealTpl||[],d=state.date,meals=entriesOn(d,'meal');
    return '<section class="card" data-usual><h2>My usual meals<small>one tap to log</small></h2>'+
      (L.length?'<div class="list">'+L.map(t=>{const s=tplSum(t);return '<div class="li"><div class="m"><b>'+esc(t.name)+'</b><span>'+Math.round(s.k)+' kcal · P '+Math.round(s.p)+' · C '+Math.round(s.c)+' · F '+Math.round(s.f)+'</span></div><button class="btn pri" data-act="mxtpluse" data-id="'+esc(t.id)+'" aria-label="Log '+esc(t.name)+'">Log</button><button class="btn sm ghost" data-act="mxtpledit" data-id="'+esc(t.id)+'">Edit</button><button class="x" data-act="tpldel" data-id="'+esc(t.id)+'" aria-label="Delete usual meal">×</button></div>'}).join('')+'</div>':emptyState('Add one below, or ask Max and tap Log + save as usual. A usual meal logs as one meal.'))+
      '<div class="row wrap" style="margin-top:12px"><button class="btn" data-act="mxnuopen">+ New usual meal</button></div>'+
      (meals.length?'<form class="row" data-form="tplsave" style="margin-top:12px"><input type="text" name="name" placeholder="Name, e.g. Usual breakfast" required aria-label="Name for your usual meal"><button class="btn" type="submit">Save</button></form><p class="faint" style="font-size:12px;margin:6px 0 0">Saves the '+meals.length+' meal'+(meals.length===1?'':'s')+' logged on '+dlabel(d)+' as one usual meal.</p>':'')+'</section>';
  }
  /* one ingredient row, shared by the Edit sheet and the New usual meal sheet */
  const tplV=v=>v==null||v===''?'':esc(v);
  function tplRow(i){
    i=i||{};
    return '<div class="pend" data-tplrow><div class="row" style="flex-wrap:nowrap;align-items:center"><input type="text" name="n" value="'+tplV(i.name)+'" aria-label="Item name" placeholder="Ingredient" style="flex:1;min-width:0"><button type="button" class="x" data-act="mxtplrow" aria-label="Remove this item">×</button></div><input type="text" name="q" value="'+tplV(i.portion)+'" aria-label="Portion" placeholder="Portion"><div class="fgrid" style="grid-template-columns:repeat(4,1fr)"><label class="fld"><span>kcal</span><input type="number" min="0" name="k" value="'+tplV(i.kcal)+'" inputmode="numeric"></label><label class="fld"><span>P g</span><input type="number" step="0.1" min="0" name="p" value="'+tplV(i.p)+'" inputmode="decimal"></label><label class="fld"><span>C g</span><input type="number" step="0.1" min="0" name="c" value="'+tplV(i.c)+'" inputmode="decimal"></label><label class="fld"><span>F g</span><input type="number" step="0.1" min="0" name="f" value="'+tplV(i.f)+'" inputmode="decimal"></label></div></div>';
  }
  const tplRowsOf=f=>Array.from(f.querySelectorAll('[data-tplrow]')).map(r=>{const g=n=>r.querySelector('[name='+n+']').value;return {name:g('n'),portion:g('q'),kcal:g('k'),p:g('p'),c:g('c'),f:g('f')}});
  const tplTotHtml=f=>'<p class="mono tpltot" data-tpltot aria-live="polite">Total '+mxTotTxt(mxTot(tplRowsOf(f)))+'</p>';
  function tplTotUpdate(f){const el=f&&f.querySelector('[data-tpltot]');if(el)el.textContent='Total '+mxTotTxt(mxTot(tplRowsOf(f)))}
  function tplEditSheet(id){
    const t=(C().mealTpl||[]).find(z=>z.id===id);if(!t)return;
    sheet('<h2>Edit usual meal</h2><form class="stack" data-form="mxtpledit" data-id="'+esc(id)+'"><label class="fld"><span>Name</span><input type="text" name="name" value="'+esc(t.name)+'" required maxlength="60"></label>'+t.items.map(tplRow).join('')+'<p class="mono tpltot" data-tpltot aria-live="polite"></p><div class="row wrap"><button class="btn" type="button" data-act="mxtpladd">+ Ingredient</button></div><div class="row wrap"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
    tplTotUpdate(document.querySelector('#layer form[data-form="mxtpledit"]'));
  }

  /* New usual meal: type the ingredients, let Max work out the numbers, fix any row, save. State survives re-renders. */
  const nuNew=()=>({name:'',text:'',rows:[{}],busy:false,msg:'',note:''});
  state.nu=state.nu||nuNew();
  function nuRead(){
    const f=document.querySelector('#layer form[data-form="nusave"]'),n=state.nu;if(!f)return;
    n.name=f.elements.name.value;n.text=f.elements.text.value;n.rows=tplRowsOf(f);
  }
  function nuSheet(){
    if(!state.nu)state.nu=nuNew();
    const n=state.nu,ai=!!state.sampleFn;
    sheet('<h2>New usual meal</h2><form class="stack" data-form="nusave" novalidate>'+
      '<label class="fld"><span>Name</span><input type="text" name="name" maxlength="60" placeholder="Overnight oats" value="'+esc(n.name)+'" autocomplete="off"></label>'+
      '<label class="fld"><span>What goes in it, with amounts</span><textarea name="text" placeholder="½ scoop whey, 45 g oats, 1 tbsp seed mix, 150 ml milk" style="min-height:76px">'+esc(n.text)+'</textarea></label>'+
      '<div class="row wrap"><button class="btn" type="button" data-act="mxnuask"'+(n.busy?' disabled':'')+'>'+(n.busy?'Max is working it out…':'Work it out with Max')+'</button></div>'+
      '<p role="status" data-numsg style="color:var(--warn);font-size:13px;margin:0"'+(n.msg?'':' hidden')+'>'+esc(n.msg)+'</p>'+
      (n.note?'<p class="muted" style="font-size:13px;margin:0">'+esc(n.note)+'</p>':'')+
      (ai?'':'<p class="muted" style="font-size:12px;margin:0">Max is off while you are signed out. Fill the rows by hand.</p>')+
      '<div class="lbl">Ingredients</div>'+n.rows.map(tplRow).join('')+
      '<div class="row wrap"><button class="btn" type="button" data-act="mxtpladd">+ Ingredient</button></div>'+
      '<p class="mono tpltot" data-tpltot aria-live="polite"></p>'+
      '<div class="row wrap"><button class="btn pri" type="submit">Save</button><button class="btn" type="submit" data-log="1">Save and log to '+esc(dlabel(state.date))+'</button><button class="btn ghost" type="button" data-act="sheetclose">Cancel</button></div></form>');
    tplTotUpdate(document.querySelector('#layer form[data-form="nusave"]'));
  }
  function nuMsg(m){state.nu.msg=m;const el=document.querySelector('#layer [data-numsg]');if(el){el.textContent=m;el.hidden=!m}}
  function recipePrompt(name,text){const p=recipeBase(name,text);return p+mxTable(p.length)}
  function recipeBase(name,text){
    return 'You are Max, a nutrition agent inside a personal tracker. The user is Pratham, an Indian vegetarian (dairy yes, no eggs). Give realistic numbers for the exact amounts he states, using Indian household measures: 1 tbsp is about 15 ml, 1 katori is about 150 ml, 1 roti is about 25 to 30 g atta, a protein powder scoop is about 30 g.\n\n'+
      'These are the ingredients of ONE recipe called "'+name+'", which he will save as a usual meal: '+text+'\n\n'+
      'Reply with strict JSON only, in this shape: {"items":[{"name":"","portion":"","ref":"","qty":0,"kcal":0,"p":0,"c":0,"f":0}],"note":"one short line"}\n'+
      'Rules: one item per ingredient, in the order he gave them. '+MX_REF_RULE+'"portion" is the amount he gave, in plain words. kcal is a number rounded to 5; p, c and f are grams rounded to 1 decimal. If an amount is missing, assume the typical amount and say so in "portion". Never refuse. If the text is not food, return "items":[] and say so in "note".';
  }
  async function nuAsk(){
    const n=state.nu;nuRead();if(n.busy)return;
    if(!n.name.trim()){nuMsg('Give the meal a name first.');return}
    if(!n.text.trim()){nuMsg('Say what goes in it, with amounts.');return}
    if(!state.sampleFn){nuMsg('Sign in to cloud sync (Settings) to use Max, or fill the rows by hand.');return}
    n.busy=true;n.msg='';n.note='';nuSheet();
    try{
      const c=mxClean(await state.sampleFn.json(recipePrompt(n.name.trim(),n.text.trim()),{}));
      if(!c.items.length)n.msg=c.note||'Max did not find any food in that. Try listing the ingredients with amounts.';
      else{n.rows=c.items;n.note=c.note}
    }catch(err){n.msg=mxErr(err)}
    n.busy=false;
    if(document.querySelector('#layer form[data-form="nusave"]'))nuSheet();
  }
  function nuSave(f,submitter){
    nuRead();const n=state.nu,items=[];
    if(!n.name.trim()){nuMsg('Give the meal a name.');return}
    for(const r of n.rows){
      if(!String(r.name).trim()&&String(r.kcal).trim()==='')continue;
      const k=mxNum(r.kcal);
      if(!String(r.name).trim()||!(k>=0&&k<=3000)){nuMsg('Each ingredient needs a name and kcal between 0 and 3000.');return}
      const x=v=>{const q=mxNum(v);return q>=0?q:0};
      items.push({name:String(r.name).trim(),portion:String(r.portion||'').trim(),kcal:Math.round(k),p:x(r.p),c:x(r.c),f:x(r.f)});
    }
    if(!items.length){nuMsg('Add at least one ingredient with a name and kcal.');return}
    const t={id:uid(),name:n.name.trim(),items},log=!!(submitter&&submitter.dataset.log);let eid=null;
    saveCfg({mealTpl:[...(C().mealTpl||[]),t]});
    if(log)eid=addEntry(tplEntry(t,state.date));
    state.nu=nuNew();closeSheet();
    toast(log?'Saved and logged '+t.name:'Saved '+t.name,{undo:()=>{if(eid)delEntry(eid);saveCfg({mealTpl:(C().mealTpl||[]).filter(z=>z.id!==t.id)})}});
    render();
  }

  /* ---------- Waiting for Max: a meal described while Max was down. A separate entry type 'mealq' (totals() only counts 'meal'),
     so it syncs like any entry and never touches the day's numbers until he taps Log on Max's estimate. ---------- */
  state.mxq=state.mxq||{};          /* id -> {busy,items,note,msg}; session only */
  const mxqTried={};                /* ids already auto-estimated this session */
  const mxqList=()=>state.entries.filter(e=>e.type==='mealq'&&e.text).sort((a,b)=>(a.ts||0)-(b.ts||0));
  function mxqPrompt(q){const sd=state.date;state.date=q.date||sd;try{return maxPrompt2(q.text,[],0)}finally{state.date=sd}}
  async function mxqEstimate(id,auto){
    const q=state.entries.find(x=>x.id===id&&x.type==='mealq');if(!q)return;
    const s=state.mxq[id]=state.mxq[id]||{};if(s.busy)return;
    if(!state.sampleFn){if(!auto){s.msg='Sign in to cloud sync (Settings) to use Max.';render()}return}
    mxqTried[id]=1;s.busy=true;s.msg='';s.items=null;render();
    try{
      const c=mxClean(await state.sampleFn.json(mxqPrompt(q),{}));
      if(c.items.length){s.items=c.items;s.note=c.note}
      else s.msg=c.question?'Max needs more detail. Delete this and describe it again in the Max box.':(c.note||'Max did not find any food in that.');
    }catch(err){s.msg=auto&&mxDown(err)?'':mxErr(err)}
    s.busy=false;render();
  }
  function mxqAuto(){
    if(!state.sampleFn)return;
    const q=mxqList().find(x=>!mxqTried[x.id]&&!(state.mxq[x.id]||{}).busy);if(!q)return;
    setTimeout(()=>mxqEstimate(q.id,true),0);
  }
  function mxqHtml(d){
    const L=mxqList().filter(q=>q.date===d);if(!L.length)return '';
    return '<div class="list" data-mxq>'+L.map(q=>{
      const s=state.mxq[q.id]||{};let o='<div class="li" data-mxqrow="'+esc(q.id)+'"><div class="m"><b>Waiting for Max</b><span style="white-space:normal">'+esc(q.text)+'</span></div>'+
        (s.items?'':'<button class="btn sm" data-act="mxqnow" data-id="'+esc(q.id)+'"'+(s.busy?' disabled':'')+'>'+(s.busy?'Estimating…':'Estimate now')+'</button>')+'<button class="x" data-act="mxqdel" data-id="'+esc(q.id)+'" aria-label="Delete this waiting meal">×</button></div>';
      if(s.msg)o+='<p role="status" style="color:var(--warn);font-size:13px;margin:0 0 8px">'+esc(s.msg)+'</p>';
      if(s.items)o+='<div class="pend" data-mxqest="'+esc(q.id)+'"><div class="row sp wrap"><span class="lbl">Max says</span><span class="mono" style="font-size:13px">'+mxTotTxt(mxTot(s.items))+'</span></div><p class="muted" style="font-size:13px;margin:4px 0 8px">'+s.items.map(i=>esc(i.name)+(i.portion?' ('+esc(i.portion)+')':'')).join(' · ')+(s.note?'. '+esc(s.note):'')+'</p><div class="row wrap"><button class="btn pri" data-act="mxqlog" data-id="'+esc(q.id)+'">Log this</button><button class="btn ghost" data-act="mxqskip" data-id="'+esc(q.id)+'">Not now</button></div></div>';
      return o;
    }).join('')+'</div>';
  }

  /* ---------- Log sheet: usual meals and recent meals as one-tap chips on top of the base Quick add sheet ---------- */
  function qchipData(){
    const usual=(C().mealTpl||[]).map((t,i)=>({t,i,n:state.entries.filter(e=>e.type==='meal'&&e.tpl===t.id).length}))
      .sort((a,b)=>b.n-a.n||b.i-a.i).map(x=>x.t);
    const since=addDays(todayStr(),-14),un=new Set((C().mealTpl||[]).map(t=>String(t.name).toLowerCase())),g={};
    state.entries.forEach(e=>{
      if(e.type!=='meal'||e.tpl||!e.name||/^Protein \+/.test(e.name)||!(e.date>=since))return;
      const k=String(e.name).toLowerCase();if(un.has(k))return;
      const x=g[k]=g[k]||{n:0,last:e};x.n++;if((e.ts||0)>=(x.last.ts||0))x.last=e;
    });
    const recent=Object.values(g).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n||(b.last.ts||0)-(a.last.ts||0)).slice(0,5).map(x=>x.last);
    return {usual,recent};
  }
  function qchipsHtml(){
    const D=qchipData();if(!D.usual.length&&!D.recent.length)return '';
    const chip=(act,id,name,k)=>'<button class="chip qchip" type="button" data-act="'+act+'" data-id="'+esc(id)+'" aria-label="Log '+esc(name)+'"><b>'+esc(name)+'</b><small>'+Math.round(k)+' kcal</small></button>';
    let o='<div data-qchips>';
    if(D.usual.length)o+='<div class="lbl" style="margin:0 0 6px">Usual meals</div><div class="qchips">'+D.usual.map(t=>chip('qchipt',t.id,t.name,tplSum(t).k)).join('')+'</div>';
    if(D.recent.length)o+='<div class="lbl" style="margin:0 0 6px">Recent</div><div class="qchips">'+D.recent.map(e=>chip('qchipr',e.id,e.name,+e.kcal||0)).join('')+'</div>';
    return o+'</div>';
  }
  if(typeof qaSheet==='function'){
    const oldQa=qaSheet;
    qaSheet=function(){
      oldQa.apply(this,arguments);
      try{
        const h=qchipsHtml(),g=document.querySelector('#layer .qgrid');
        if(h&&g)g.insertAdjacentHTML('beforebegin',h);
      }catch(e){}
    };
  }
  try{const st=document.createElement('style');st.textContent='.qchips{display:flex;gap:8px;overflow-x:auto;padding:0 0 10px;margin:0 -2px;scrollbar-width:thin}.qchip{flex:none;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;min-height:44px;max-width:72vw;padding:6px 14px;text-align:left}.qchip b{font-weight:600;font-size:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qchip small{font-size:11px;color:var(--mute)}';document.head.appendChild(st)}catch(e){}

  /* ---------- Fuel ---------- */
  try{const st=document.createElement('style');st.textContent='.fuelpair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s3);align-items:start;margin-top:var(--s4)}.fuelpair .statrow{margin-top:0;display:block}.macros{min-width:0;padding:var(--s3) var(--s4);border-radius:var(--r1);background:var(--tint)}.macros summary{position:relative;padding:0;display:flex;flex-direction:column;gap:var(--s1);min-height:44px;cursor:pointer;list-style:none}.macros summary::-webkit-details-marker{display:none}.macros summary .lbl{padding-right:20px}.macros summary .mono{font-size:14px;line-height:1.1;min-height:30.8px;display:flex;align-items:center;overflow-wrap:anywhere}.macros summary small{font-size:12px;color:var(--mute)}.macros .chev{position:absolute;top:2px;right:2px;width:8px;height:8px;border-right:2px solid var(--mute);border-bottom:2px solid var(--mute);transform:rotate(45deg);transition:transform .2s}.macros[open] .mxhint{display:none}.macros[open] .chev{transform:rotate(-135deg);top:6px}.macros .mrow{padding:var(--s3) 0 0}.mrow__h{display:flex;flex-direction:column;gap:2px;font-size:14px;margin-bottom:6px}.mrow__h .mono{color:var(--mute);font-size:12px}.macros .bar{height:6px}';document.head.appendChild(st);document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.classList&&d.classList.contains('macros')){try{localStorage.setItem('ld.macrosOpen',d.open?'1':'0')}catch(e){}}},true)}catch(e){}
  try{if(!document.getElementById('r2-body')){const st=document.createElement('style');st.id='r2-body';st.textContent='.mxbar{height:8px;border-radius:99px;background:var(--hair);overflow:hidden}.mxbar i{display:block;height:100%;border-radius:99px;background:var(--accent)}.mx-over{font-weight:500;color:var(--warn)}.week button{position:relative;padding-top:16px}.wkdot{position:absolute;top:6px;left:50%;margin-left:-4px;width:8px;height:8px;border-radius:50%;box-sizing:border-box}.wkdot.done{background:var(--accent)}.wkdot.missed{border:1.5px solid var(--accent)}.wkn{margin:var(--s2) 0 0;font-size:13px;color:var(--mute)}';document.head.appendChild(st)}}catch(e){}
  function weekDots(w){
    if(!w)return '';
    const t=todayStr();let done=0,pl=0;
    w.querySelectorAll('button[data-d]').forEach(b=>{const x=b.dataset.d,pn=PLAN[DOW[parse(x).getDay()]],planned=!!(pn&&pn.name!=='Rest'),g=!!(day(x).habits||{}).gym;
      if(planned)pl++;if(g)done++;
      const st=g?'done':(planned&&x<t?'missed':'');
      const nm=Array.from(b.children).map(c=>c.textContent.trim()).filter(Boolean).join(' ');
      if(st){const i=document.createElement('i');i.className='wkdot '+st;i.setAttribute('aria-hidden','true');b.appendChild(i)}
      b.setAttribute('aria-label',nm+(g?', done':(st==='missed'?', planned, not done':(planned?', planned':', rest'))));
    });
    return '<p class="wkn">'+done+' of '+pl+' this week</p>';
  }
  function mealRow2(e){
    return '<div class="li"><div class="m"><b>'+esc(e.name)+'</b><span>'+(e.portion?esc(e.portion)+' · ':'')+Math.round(e.kcal||0)+' kcal · P '+Math.round(e.p||0)+' · C '+Math.round(e.c||0)+' · F '+Math.round(e.f||0)+'</span></div><button class="btn sm ghost" data-act="entedit" data-id="'+e.id+'">Edit</button><button class="btn sm ghost" data-act="mxstar" data-id="'+e.id+'" aria-label="Save as usual meal" title="Save as usual meal">★</button><button class="x" data-act="entdel" data-id="'+e.id+'" aria-label="Delete">×</button></div>';
  }
  function newFuel(){
    const d=state.date,T=C().targets,tot=totals(d),meals=entriesOn(d,'meal').sort((a,b)=>a.ts-b.ts);
    const wk=[];for(let i=0;i<7;i++)wk.push(totals(addDays(todayStr(),-i)).p);
    const pd=wk.filter(x=>x>0),pav=pd.length?Math.round(sum(pd,x=>x)/pd.length):null;
    const left=T.kcal-tot.kcal,isT=d===todayStr();
    const chips=[{text:'Water '+(tot.water/1000).toFixed(2)+' of '+(T.waterMl/1000)+' L',tone:tot.water>=T.waterMl?'good':''}];
    if(pav!=null)chips.push({text:'7-day protein average '+pav+' g',tone:pav>=T.protein?'good':'warn'});
    const hero=secHero({scene:'table',eyebrow:'Fuel · '+dlabel(d),title:isT?'Protein so far':'Protein that day',number:String(Math.round(tot.p)),unit:'of '+T.protein+' g',
      sub:(left>=0?Math.round(left)+' kcal left '+(isT?'today':'that day')+'.':Math.round(-left)+' kcal over '+(isT?'today':'that day')+'.')+' Spread protein over four meals of 30 to 40 g.',chips:chips});
    const mac=(label,v,t,nm,kn)=>{const un=nm>0&&kn===0,pt=nm>0&&kn>0&&kn<nm;return {label:label,value:un?'not logged':(pt?'at least ':'')+Math.round(v),sub:'of '+t+(label==='Calories'?' kcal':' g')}};
    const calTile=statRow([{label:'Calories',value:String(Math.round(tot.kcal)),sub:'of '+T.kcal+' kcal'}]);
    const mrow=(label,v,t,nm,kn)=>{const un=nm>0&&kn===0,pt=nm>0&&kn>0&&kn<nm,val=un?'not logged':(pt?'at least ':'')+Math.round(v),w=un||!(t>0)?0:Math.min(100,Math.max(0,v/t*100));return {label:label,val:val,short:un?'–':(pt?'≥':'')+Math.round(v),w:w,t:t}};
    const mrows=[{label:'Protein',val:String(Math.round(tot.p)),short:String(Math.round(tot.p)),w:T.protein>0?Math.min(100,Math.max(0,tot.p/T.protein*100)):0,t:T.protein},mrow('Carbs',tot.c,T.carbs,tot.nM,tot.cK),mrow('Fat',tot.f,T.fat,tot.nM,tot.fK)];
    const macros='<details class="macros"'+(()=>{try{return localStorage.getItem('ld.macrosOpen')==='1'?' open':''}catch(e){return ''}})()+'><summary><span class="lbl">Macros</span><span class="mono">P '+mrows[0].short+' · C '+mrows[1].short+' · F '+mrows[2].short+'</span><small>g<span class="mxhint"> · tap to open</span></small><i class="chev" aria-hidden="true"></i></summary>'+mrows.map(r=>{const nb=r.val==='not logged',hasT=r.t>0,v=parseFloat(String(r.val).replace(/[^0-9.]/g,''))||0,over=hasT&&!nb&&v>r.t?Math.round(v-r.t):0;
      const txt=nb?'not logged':r.val+(hasT?' g of '+r.t+' g':' g');
      return '<div class="mrow"><div class="mrow__h"><span>'+r.label+'</span><span class="mono">'+txt+(over?' <b class="mx-over">+'+over+' g over</b>':'')+'</span></div>'+(hasT?'<div class="mxbar" role="img" aria-label="'+r.label+' '+(nb?'not logged':v+' g of '+r.t+' g'+(over?', '+over+' g over':''))+'"><i style="width:'+(nb?0:Math.min(100,Math.max(0,v/r.t*100))).toFixed(1)+'%"></i></div>':'')+'</div>'}).join('')+'</details>';
    const stats='<div class="fuelpair">'+calTile+macros+'</div>';
    const mealsCard='<section class="card" data-meals><h2>Meals<small>'+meals.length+' logged</small></h2>'+(()=>{const q=mxqHtml(d);return q+(meals.length?'<div class="list">'+meals.map(mealRow2).join('')+'</div>':q?'':emptyState('Nothing logged for '+dlabel(d)+' yet. Tell Max what you ate, or tap Log on a usual meal.'))})()+'</section>';
    const water='<section class="card"><h2>Water<small>'+(tot.water/1000).toFixed(2)+' of '+(T.waterMl/1000)+' L</small></h2>'+slideTile({icon:IC2.water,label:'Today',key:'water',val:Math.max(0,tot.water),min:0,max:5000,step:50,fmt:v=>v.toLocaleString('en-IN')+' ml',target:T.waterMl,targetTxt:(T.waterMl/1000)+' L goal',btns:[-50,50,250]})+'</section>';
    mxqAuto();
    const prog=!!(window.PROGRAM&&PROGRAM.on(d));
    const warn=prog?PROGRAM.fuelWarn(d):'',planMeals=prog?PROGRAM.mealsCard(d):'';
    return hero+seg('fuel')+dateNav()+warn+stats+'<div class="grid w2"><div class="col">'+maxCard()+usualCard()+'</div><div class="col">'+mealsCard+water+planMeals+'</div></div>';
  }

  /* ---------- events (own data-form / data-act names; the base handlers ignore them) ---------- */
  function mxRead(f){
    const e=state.mx;if(!e.items)return;
    e.items=e.items.map((it,n)=>{const g=k=>{const el=f.elements[k+n];return el?el.value:''};return {name:g('n'),portion:g('q'),kcal:g('k'),p:g('p'),c:g('c'),f:g('f')}});
    if(f.elements.sname)e.saveName=f.elements.sname.value;
  }
  const mxStop=ev=>{ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation()};
  document.addEventListener('submit',ev=>{
    const f=ev.target.closest&&ev.target.closest('[data-form="mxask"],[data-form="mxlog"],[data-form="mxtpledit"],[data-form="nusave"]');if(!f)return;
    mxStop(ev);
    const k=f.dataset.form,e=state.mx;
    if(k==='nusave'){nuSave(f,ev.submitter);return}
    if(k==='mxask'){askMax(String(new FormData(f).get('text')||'').trim(),[]);return}
    if(k==='mxtpledit'){
      const L=C().mealTpl||[],t=L.find(z=>z.id===f.dataset.id);if(!t)return closeSheet();
      const nm=String(f.elements.name.value||'').trim();if(!nm)return;
      const items=[];f.querySelectorAll('[data-tplrow]').forEach(r=>{
        const g=n=>r.querySelector('[name='+n+']').value,k2=mxNum(g('k')),name=g('n').trim();if(!name||!(k2>=0))return;
        const x=n=>{const v=mxNum(g(n));return v>=0?v:0};
        items.push({name,portion:g('q').trim(),kcal:Math.round(k2),p:x('p'),c:x('c'),f:x('f')});
      });
      if(!items.length){toast('Keep at least one item, or delete the usual meal.',{noUndo:true});return}
      saveCfg({mealTpl:L.map(z=>z.id===t.id?{...z,name:nm,items}:z)});closeSheet();toast('Saved '+nm,{noUndo:true});render();return;
    }
    mxRead(f);
    const rows=e.items.filter(i=>String(i.name).trim()&&mxNum(i.kcal)>=0&&mxNum(i.kcal)<=3000);
    if(!rows.length){e.msg='Fill in a name and kcal for at least one item.';render();return}
    const save=!!(ev.submitter&&ev.submitter.dataset.save),d=state.date,ids=[];
    const items=rows.map(i=>{const g=v=>{const x=mxNum(v);return x>=0?x:0};return {name:String(i.name).trim(),portion:String(i.portion||'').trim(),kcal:Math.round(mxNum(i.kcal)),p:g(i.p),c:g(i.c),f:g(i.f)}});
    items.forEach(i=>ids.push(addEntry({type:'meal',...i,date:d})));
    let tid=null;
    if(save){
      const nm=String(e.saveName||'').trim()||items[0].name;tid=uid();
      saveCfg({mealTpl:[...(C().mealTpl||[]),{id:tid,name:nm,items:items.map(x=>({...x}))}]});
    }
    clearPhotos();state.mx=mxNew();
    toast((save?'Logged and saved as usual':(items.length===1?'Meal logged':items.length+' items logged')),{undo:()=>{ids.forEach(id=>delEntry(id));if(tid)saveCfg({mealTpl:(C().mealTpl||[]).filter(z=>z.id!==tid)})}});
    render();
  },true);
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="mxopt"],[data-act="mxclear"],[data-act="mxsaveopen"],[data-act="mxsavecancel"],[data-act="mxstar"],[data-act="mxtpledit"],[data-act="mxtplrow"],[data-act="mxtpladd"],[data-act="mxtpluse"],[data-act="mxnuopen"],[data-act="mxnuask"],[data-act="tpldel"]');if(!t)return;
    const a=t.dataset.act,e=state.mx;
    if(a==='mxopt'){mxStop(ev);const q=e.question;if(!q)return;const ans=(e.answers||[]).concat([{q:q.text,a:q.options[+t.dataset.i]||''}]);askMax(e.asked||e.text,ans);return}
    if(a==='mxclear'){mxStop(ev);clearPhotos();state.mx=mxNew();render();return}
    if(a==='mxsaveopen'||a==='mxsavecancel'){mxStop(ev);const f=t.closest('form');if(f)mxRead(f);e.saveOpen=a==='mxsaveopen';render();return}
    if(a==='mxstar'){
      mxStop(ev);const m=state.entries.find(x=>x.id===t.dataset.id);if(!m)return;
      const id=uid();saveCfg({mealTpl:[...(C().mealTpl||[]),{id,name:m.name,items:[{name:m.name,portion:m.portion||'',kcal:+m.kcal||0,p:+m.p||0,c:+m.c||0,f:+m.f||0}]}]});
      toast('Saved '+m.name+' as a usual meal',{undo:()=>saveCfg({mealTpl:(C().mealTpl||[]).filter(z=>z.id!==id)})});render();return;
    }
    if(a==='mxtpledit'){mxStop(ev);tplEditSheet(t.dataset.id);return}
    if(a==='mxtplrow'){mxStop(ev);const r=t.closest('[data-tplrow]'),f=t.closest('form');if(r)r.remove();tplTotUpdate(f);if(f&&f.dataset.form==='nusave')nuRead();return}
    if(a==='mxtpladd'){
      mxStop(ev);const f=t.closest('form'),tot=f&&f.querySelector('[data-tpltot]');if(!tot)return;
      tot.insertAdjacentHTML('beforebegin',tplRow({}));
      const rs=f.querySelectorAll('[data-tplrow]'),inp=rs[rs.length-1].querySelector('input[name=n]');
      if(f.dataset.form==='nusave')nuRead();tplTotUpdate(f);try{inp.focus()}catch(x){}return;
    }
    if(a==='mxtpluse'){
      mxStop(ev);const tp=(C().mealTpl||[]).find(z=>z.id===t.dataset.id);if(!tp)return;
      const id=addEntry(tplEntry(tp,state.date));toast('Logged '+tp.name,{undo:()=>delEntry(id)});return;
    }
    if(a==='mxnuopen'){mxStop(ev);nuSheet();return}
    if(a==='mxnuask'){mxStop(ev);nuAsk();return}
    if(a==='tpldel'){
      mxStop(ev);const old=C().mealTpl||[],tp=old.find(z=>z.id===t.dataset.id);if(!tp)return;
      saveCfg({mealTpl:old.filter(z=>z.id!==tp.id)});toast('Deleted '+tp.name,{undo:()=>saveCfg({mealTpl:old})});render();
    }
  },true);
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="qchipt"],[data-act="qchipr"],[data-act="mxqsave"],[data-act="mxqnow"],[data-act="mxqdel"],[data-act="mxqlog"],[data-act="mxqskip"]');if(!t)return;
    const a=t.dataset.act,id=t.dataset.id;mxStop(ev);
    if(a==='qchipt'){
      const tp=(C().mealTpl||[]).find(z=>z.id===id);if(!tp)return;
      const eid=addEntry(tplEntry(tp,state.date));closeSheet();toast('Logged '+tp.name,{undo:()=>delEntry(eid)});return;
    }
    if(a==='qchipr'){
      const m=state.entries.find(x=>x.id===id&&x.type==='meal');if(!m)return;
      const e={type:'meal',name:m.name,portion:m.portion||'',kcal:+m.kcal||0,p:+m.p||0,c:+m.c||0,f:+m.f||0,date:state.date};
      const eid=addEntry(e);closeSheet();toast('Logged '+m.name,{undo:()=>delEntry(eid)});return;
    }
    if(a==='mxqsave'){
      const e=state.mx,text=String(e.text||'').trim();if(!text)return;
      const q=addEntry({type:'mealq',text:text.slice(0,500),date:state.date});mxqTried[q]=1;
      state.mx=mxNew();render();
      toast('Saved. Max will estimate it when he is back.',{undo:()=>delEntry(q)});return;
    }
    const q=state.entries.find(x=>x.id===id&&x.type==='mealq');if(!q)return;
    if(a==='mxqnow'){mxqEstimate(id,false);return}
    if(a==='mxqdel'){
      const snap={...q};delEntry(id);delete state.mxq[id];
      toast('Removed',{undo:()=>{if(!state.entries.some(z=>z.id===snap.id)){state.entries.push(snap);wSet('entries',snap.id);render()}}});render();return;
    }
    if(a==='mxqskip'){delete state.mxq[id];render();return}
    if(a==='mxqlog'){
      const s=state.mxq[id];if(!s||!s.items)return;
      const snap={...q},d=q.date||state.date,ids=s.items.map(i=>addEntry({type:'meal',name:i.name,portion:i.portion||'',kcal:i.kcal,p:i.p,c:i.c,f:i.f,date:d}));
      delEntry(id);delete state.mxq[id];
      toast(ids.length===1?'Meal logged':ids.length+' items logged',{undo:()=>{ids.forEach(x=>delEntry(x));if(!state.entries.some(z=>z.id===snap.id)){state.entries.push(snap);wSet('entries',snap.id)}render()}});render();
    }
  },true);
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t)return;
    if(t.id==='mxtext'){state.mx.text=t.value;return}
    const nf=t.closest&&t.closest('[data-form="nusave"],[data-form="mxtpledit"]');
    if(nf){if(nf.dataset.form==='nusave')nuRead();tplTotUpdate(nf);return}
    const f=t.closest&&t.closest('[data-form="mxlog"]');
    if(f){mxRead(f);const el=document.getElementById('mxtot');if(el)el.textContent=mxTotTxt(mxTot(state.mx.items))}
  });

  /* the remove-set cross on a logged set gets a 44 px hit area without growing the chip */
  try{const st=document.createElement('style');st.textContent='.setchip{align-items:center}.setchip button[data-act="setdel"]{min-width:44px;min-height:44px;margin:-14px -10px -14px 0}.exrow,.ex{min-width:0}.bd-libbtn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:44px;padding:var(--s2) 0;background:none;border:0;color:var(--fg);font:inherit;text-align:left;cursor:pointer}.bd-libbtn .muted{font-size:12px}.bd-lib .cue{margin:0 0 var(--s2)}.bd-li{display:block}.swapnote{display:flex;align-items:center;justify-content:space-between;gap:var(--s2);flex-wrap:wrap;padding:var(--s1) 0;font-size:13px;color:var(--mute)}.swapnote span{min-width:0;overflow-wrap:anywhere}.tpltot{font-size:13px;margin:0}';document.head.appendChild(st)}catch(e){}

  /* ---------- install ---------- */
  vTrain=function(){return newTrain()};
  vFuel=function(){return newFuel()};
  if(oldWrap)xWrap=function(v,html){
    if((v==='train'||v==='fuel')&&String(html).indexOf('data-body-seg')>=0){state.bodyView=v;return html}
    return oldWrap(v,html);
  };
})();
