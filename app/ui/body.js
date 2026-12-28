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

  /* ---------- Max 2: assume nothing. Max reads and names the food; the APP checks every amount against his words,
     asks for what is missing and does the arithmetic. ---------- */
  const mxNew=()=>({busy:false,text:'',reply:null,items:null,asks:[],note:'',saveName:'',msg:'',later:false,asked:'',fixes:[],fix:'',answers:{},draft:{},missed:false,ed:{},open:{},removed:{},saveOpen:false,nph:0,qid:null,wq:false});
  state.mx=state.mx||mxNew();
  const mxNum=v=>{const x=typeof v==='number'?v:parseFloat(v);return isFinite(x)?x:NaN};
  const mxR=(v,k)=>Math.round(v*k)/k;
  const mxS=(v,n)=>String(v==null?'':v).trim().slice(0,n);
  /* per 100 g: kcal, p, c, f, kind. No added fat unless fried. */
  const STAPLES={'Rice cooked':[130,2.7,28.2,0.3,'plain'],'Phulka / roti (atta)':[341,12.1,69.4,1.7,'plain'],'Dal cooked':[75,4.8,12.5,0.5,'cooked'],'Rajma or chana gravy':[105,6,17.5,1,'cooked'],'Sambar':[50,2.4,8.8,0.4,'cooked'],'Mixed veg sabzi':[55,2.2,10.5,0.3,'cooked'],'Aloo sabzi':[85,2,19,0.2,'cooked'],'Paneer':[290,18,4,22,'plain'],'High protein paneer':[250,25,3.5,15,'plain'],'Curd':[62,3.3,4.7,3.3,'plain'],'Milk toned':[58,3.2,4.7,3,'drink'],'Milk full cream':[86,3.3,4.8,6,'drink'],'Oats dry':[389,16.9,66.3,6.9,'raw'],'Almonds':[579,21.2,21.6,49.9,'raw'],'Idli':[135,4.3,28.5,0.4,'cooked'],'Dosa plain':[165,3.9,34,1.2,'cooked'],'Poha cooked':[130,2.6,28.5,0.4,'cooked'],'Upma cooked':[110,3.4,22.5,0.6,'cooked'],'White bread':[265,8.5,50,3.2,'plain'],'Brown bread':[250,9.5,46,3.2,'plain'],'Puri fried':[350,6.5,42.5,17.5,'fried'],'Potato boiled':[87,1.9,20.1,0.1,'plain'],'Bhujia':[560,13,42,38,'packaged']};
  const ROTI='Phulka / roti (atta)';
  const KINDS=['raw','plain','cooked','fried','packaged','drink','usual'];
  const ADDS={oil:[45,0,5],ghee:[45,0,5],butter:[36,0,4.1],sugar:[16,4,0]};   /* one tsp: kcal, carbs g, fat g */
  const ADDW={oil:/oil|\btel\b|tadka/,ghee:/ghee/,butter:/butter|makkhan/,sugar:/sugar|cheeni|chini|shakkar|sweet|meetha/};
  const UNITW={katori:/\bkator[ia]s?\b/,bowl:/\bbowls?\b/,plate:/\b(plates?|thali)\b/,glass:/\bglass(es)?\b/,cup:/\b(cups?|mugs?)\b/,scoop:/\bscoops?\b/,serving:/\b(servings?|portions?|helpings?)\b/,tbsp:/\b(tbsp|tablespoons?)\b/,tsp:/\b(tsp|teaspoons?)\b/,ml:/\b(ml|l|litres?|liters?)\b/,g:/\b(g|gm|gms|gr|grams?|kg|kgs|kilos?)\b/};
  const NUMW={a:1,an:1,one:1,ek:1,single:1,two:2,do:2,couple:2,pair:2,three:3,teen:3,four:4,char:4,five:5,paanch:5,six:6,seven:7,eight:8,nine:9,ten:10,half:0.5,aadha:0.5,adha:0.5,quarter:0.25,dedh:1.5,dhai:2.5};
  const SIZEU=['bowl','plate','glass','cup','serving','scoop'];
  const LOOSE=['raw','fried','packaged'];   /* light, dry or fried: a remembered volume is not its weight */
  const ONE=/(^| )(roti|phulka|chapati|chapathi|chapatti|paratha|parantha|naan|kulcha|bhatura|bhakri|thepla|puri|poori|dosa|idli|uttapam|cheela|chilla|vada|vadai|samosa|kachori|puff|cutlet|momo|sandwich|burger|biscuit|cookie|rusk|toast|slice|piece|laddu|ladoo|gulab jamun|modak|banana|apple|orange|mango|guava|cucumber|tomato|date|chai|tea|coffee|kaapi|latte|cappuccino)$/;
  const mxBig=(key,low)=>/(^| )bread$/.test(key)?'How big is one slice of '+low+'?':'How big is one '+(key==='roti'||ONE.test(key)?'':'piece of ')+low+'?';
  const mxMany=(key,low)=>'How many '+(/(^| )bread$/.test(key)?'slices of '+low:/s$/.test(low)?low:/(ch|sh|x|tomato|potato|mango)$/.test(low)?low+'es':/[^aeiou]y$/.test(low)?low.slice(0,-1)+'ies':low+'s')+'?';
  const SIZEOPT={katori:[100,150,200],bowl:[150,250,350,450],glass:[200,250,300],cup:[150,200,250],serving:[100,150,200,250],scoop:[25,30,35]};
  const sizeMl=u=>u==='bowl'||u==='glass'||u==='cup';
  /* one spelling for both sides of the quote check: lower case, fractions as decimals, "150g" split, no punctuation */
  const mxNorm=t=>String(t||'').toLowerCase().replace(/(\d)\s*½/g,'$1.5').replace(/½/g,' 0.5 ').replace(/¼/g,' 0.25 ').replace(/¾/g,' 0.75 ').replace(/\b1\s*\/\s*2\b/g,'0.5').replace(/\b1\s*\/\s*4\b/g,'0.25').replace(/\b3\s*\/\s*4\b/g,'0.75')
    .replace(/(\d)(?=[a-z])/g,'$1 ').replace(/([a-z])(?=\d)/g,'$1 ').replace(/(^|\D)\./g,'$1 ').replace(/\.(?=\D|$)/g,' ').replace(/[^a-z0-9.\u0900-\u097f]+/g,' ').trim();
  function mxFound(quote,hay,photo){
    const q=mxNorm(quote);if(!q)return '';
    if(q==='photo')return photo?q:'';
    const h=' '+hay+' ';return h.indexOf(' '+q+(/\d$/.test(q)?' ':''))>=0?q:'';
  }
  /* does the quoted text really say this number? */
  function mxSays(q,n){
    const set=[];q.split(' ').forEach(w=>{if(/^\d+(\.\d+)?$/.test(w))set.push(+w);else if(Object.prototype.hasOwnProperty.call(NUMW,w))set.push(NUMW[w])});
    if(/\bdozen\b/.test(q))(set.length?set.slice():[1]).forEach(x=>set.push(x*12));
    if(/\b(kg|kgs|kilos?|l|litres?|liters?)\b/.test(q))set.slice().forEach(x=>set.push(x*1000));
    if(/\b(tbsp|tablespoons?)\b/.test(q))set.slice().forEach(x=>set.push(x*3));
    if(set.indexOf(0.5)>=0)set.slice().forEach(x=>{if(x>=1)set.push(x+0.5)});
    if(!set.length)return n===1&&Object.values(UNITW).some(r=>r.test(q));
    return set.some(x=>Math.abs(x-n)<0.01);
  }
  const mxUnit=u=>{u=mxS(u,20).toLowerCase();if(/^(g|gm|gms|gram|grams)$/.test(u))return 'g';if(u==='glass'||u==='glasses')return 'glass';u=u.replace(/s$/,'');return u==='pc'||u==='pcs'?'piece':u};
  const mxKey=name=>{const k=mxNorm(name).split(' ').map(w=>w.length>3&&!/(ss|us)$/.test(w)?w.replace(/s$/,''):w).join(' ');return /^((plain|wheat) )?(phulka|roti|chapati|chapathi|chapatti)$/.test(k)?'roti':k};

  function mxClean(r){
    const arr=Array.isArray(r&&r.items)?r.items:[],items=[];
    arr.slice(0,20).forEach(it=>{
      const name=mxS(it&&it.name,120);if(!name)return;
      const am=it.amount||{},sz=it.size||{},h=it.per100||{},kind=mxS(it.kind,12).toLowerCase(),t=v=>{const x=mxNum(v);return x>=0&&x<=1000?mxR(x,10):0};
      items.push({name,kind:KINDS.indexOf(kind)>=0?kind:'cooked',base:mxS(it.base,60),
        amount:{n:mxNum(am.n),unit:mxUnit(am.unit),quote:mxS(am.quote,120)},size:{grams:mxNum(sz.grams),quote:mxS(sz.quote,120)},unit_grams:mxNum(it.unit_grams),
        per100:{kcal:mxNum(h.kcal),p:t(h.p),c:t(h.c),f:t(h.f)},
        adds:(Array.isArray(it.adds)?it.adds:[]).slice(0,6).map(a=>({what:mxS(a&&a.what,10).toLowerCase(),tsp:a&&a.tsp!=null?mxNum(a.tsp):null,quote:mxS(a&&a.quote,120)})),
        kcal:mxNum(it.kcal),p:t(it.p),c:t(it.c),f:t(it.f)});
    });
    return {items,note:mxS(r&&r.note,240),saveName:mxS(r&&(r.save_name||r.saveName),60)};
  }
  const mxStaple=it=>{const b=(it.base||'').toLowerCase(),k=Object.keys(STAPLES).find(n=>n.toLowerCase()===b);const u=(it.amount||{}).unit;return k||((!u||u==='piece')&&mxKey(it.name)==='roti'?ROTI:'')};
  const mxBad=it=>{if(it.kind==='usual'||mxStaple(it))return false;const h=it.per100;return !(h.kcal>=0&&h.kcal<=900)||h.p+h.c+h.f>105};

  /* "no oil" covers only the dish it was said about; when in doubt it covers nothing and the app asks */
  const NOOIL=/\b(no oil|without oil|bina tel|oil free|without any oil|no added oil)\b/g;
  const mxToks=t=>mxNorm(t).split(' ').map(w=>{if(w.length>3&&!/(ss|us)$/.test(w))w=w.replace(/s$/,'');return /^(phulka|roti|chapati|chapathi|chapatti)$/.test(w)?'roti':w==='sabji'?'sabzi':w});
  /* his words cut into clauses before punctuation is dropped; msgs = his first text and each correction */
  const mxClauses=msgs=>[].concat(...msgs.map(m=>{const a=String(m||'').split(/[,;\n\r+]|\.(?!\d)|\b(?:and|aur|but)\b/i).map(mxNorm).filter(Boolean);return a.map((t,i)=>({t,last:i===a.length-1}))}));
  /* does this clause contain a word of the item's name? */
  function mxNames(words,name){
    const own=mxToks(name).filter(w=>w.length>=3),sure=own.filter(w=>w!=='sabzi'&&w!=='curry');
    return (sure.length?sure:own).some(w=>words.indexOf(w)>=0);
  }
  /* the item(s) named nearest to one end of these words, and where */
  function mxNear(words,names,last){
    let best=-1;
    const at=names.map(n=>{const p=words.map((w,i)=>mxNames([w],n)?i:-1).filter(i=>i>=0);return p.length?p[last?p.length-1:0]:-1});
    at.forEach(p=>{if(p>=0&&(best<0||(last?p>best:p<best)))best=p});
    return {best,items:at.map((p,i)=>p===best&&p>=0?i:-1).filter(i=>i>=0)};
  }
  /* which items (true/false, in order) he said have no oil */
  function mxNoOil(clauses,names){
    const free=names.map(()=>false),toks=names.map(mxToks),sabzis=toks.map((t,i)=>t.indexOf('sabzi')>=0?i:-1).filter(i=>i>=0);
    const cover=list=>list.forEach(i=>{free[i]=true});
    clauses.forEach(c=>{
      const found=[...c.t.matchAll(NOOIL)];if(!found.length)return;
      const rest=c.t.replace(NOOIL,' '),w=mxToks(rest);
      if(!names.some(n=>mxNames(w,n))){
        if(w.indexOf('sabzi')>=0){if(sabzis.length===1)cover(sabzis)}
        else if(w.indexOf('curry')<0&&(c.last||/\b(everything|anything|all|sab|whole meal)\b/.test(rest)))free.fill(true);
        return;
      }
      /* the clause names dishes: each phrase covers only the nearest one */
      found.forEach(m=>{
        const before=mxToks(c.t.slice(0,m.index)),after=mxToks(c.t.slice(m.index+m[0].length).trim()),b=mxNear(before,names,true),f=mxNear(after,names,false);
        if(after[0]==='in'&&f.items.length)cover(f.items);                       /* "no oil in the dal" */
        else if(b.items.length){
          /* "dal sabzi no oil": the nearer word is a sabzi we cannot place */
          if(!before.slice(b.best+1).some(x=>(x==='sabzi'||x==='curry')&&!b.items.some(i=>toks[i].indexOf(x)>=0)))cover(b.items);
        }else if(before.indexOf('sabzi')>=0){if(sabzis.length===1)cover(sabzis)}
        else if(before.indexOf('curry')<0)cover(f.items);
      });
    });
    return free;
  }
  const ROTI_COOKED={kcal:255,p:9,c:52,f:1.3};   /* per 100 g of cooked phulka; the staple line is dry atta */

  /* tea and coffee: the app counts them black and asks about milk; Max's own figure is never used */
  const BLACK={kcal:1,p:0,c:0.2,f:0};   /* per 100 ml */
  const NOMILK=/\b(black|no milk|without milk|without any milk|no added milk|milk free|bina (milk|doodh|dudh)|green tea|lemon tea|nimbu (chai|tea))\b/;
  const MILKW=/\b(milk|doodh|dudh|latte|cappuccino)\b/;
  const mxBrew=w=>w==='chai'||w==='tea'?'tea':w==='coffee'||w==='kaapi'||w==='latte'||w==='cappuccino'?'coffee':'';
  /* 'tea', 'coffee' or '' for one of Max's items: not a biscuit, a cake, or a bottle or can */
  function mxTea(raw){
    if(raw.kind==='packaged'||raw.kind==='usual'||/\b(bottles?|cans?|tetra)\b/.test(mxNorm(raw.amount.quote))||/\b(biscuits?|cakes?|cookies?|rusks?|bun|bread|toast|candy|toffee|chocolate|ice ?cream|powder|beans?|leaves|bottled?|canned|can|tetra)\b/.test(mxNorm(raw.name)))return '';
    return mxToks(raw.name).map(mxBrew).find(Boolean)||'';
  }
  const mxPlainMilk=name=>{const w=mxToks(name),m=/^(milk|doodh|dudh)$/;return w.some(x=>m.test(x))&&w.every(x=>m.test(x)||/^(toned|full|cream|hot|warm|cow|buffalo|double|skim|skimmed|low|fat)$/.test(x))};
  /* his words about each drink, and which of Max's "milk" items are only the milk in a drink */
  function mxDrinks(clauses,list){
    const tea=list.map(mxTea),names=list.map(i=>i.name),said=list.map(()=>''),used=new Set();
    let cur=[];
    clauses.forEach((c,n)=>{
      const w=mxToks(c.t),brews=w.map(mxBrew).filter(Boolean);
      if(brews.length){
        const score=tea.map((t,i)=>brews.indexOf(t)<0?0:1+mxToks(names[i]).filter(x=>w.indexOf(x)>=0).length),best=Math.max(0,...score);
        cur=best?score.map((s,i)=>s===best?i:-1).filter(i=>i>=0):[];
      }else if(!(/^(with|no|without|bina|black)\b/.test(c.t)||/^(some |little )?(milk|doodh|dudh)$/.test(c.t)||!names.some(x=>mxNames(w,x))))cur=[];
      if(cur.length){used.add(n);cur.forEach(i=>{said[i]+=' '+c.t})}
    });
    const separate=clauses.some((c,n)=>!used.has(n)&&MILKW.test(c.t.replace(NOMILK,' ')));
    const skip=list.map((i,n)=>!tea[n]&&tea.some(Boolean)&&!separate&&mxPlainMilk(i.name));
    return {tea,said,skip};
  }

  /* The checks. saidText is everything he wrote; opts.answers are the chips he tapped (they only fill gaps). */
  function mxPlan(reply,saidText,sizes,hasPhoto,opts){
    opts=opts||{};sizes=sizes||{};
    const r=mxClean(reply),said=mxNorm(saidText),ans=opts.answers||{},usual=opts.usual||C().mealTpl||[],pieces=sizes.pieces||{},asks=[],items=[],seen={};
    const clauses=mxClauses(opts.msgs||[saidText]),names=r.items.map(i=>i.name),free=mxNoOil(clauses,names),drinks=mxDrinks(clauses,r.items);
    const ask=(item,a)=>{let x=asks.find(z=>z.id===a.id);if(!x){x=Object.assign({foods:[]},a);asks.push(x)}if(x.foods.indexOf(item.name)<0)x.foods.push(item.name);item.need.push(a.id)};
    r.items.forEach((raw,ix)=>{
      const noOil=free[ix];
      const k0=mxKey(raw.name);seen[k0]=(seen[k0]||0)+1;
      const key=k0+(seen[k0]>1?'#'+seen[k0]:''),low=raw.name.toLowerCase();
      if((opts.removed||{})[key]||drinks.skip[ix])return;
      const tea=drinks.tea[ix];
      const am=raw.amount;
      let q=mxFound(am.quote,said,hasPhoto),n=am.n,unit=am.unit||'piece',ok=!!q&&n>0&&n<=5000;
      if(ok&&q!=='photo'){
        const named=Object.keys(UNITW).filter(u=>UNITW[u].test(q));
        if(named.length)unit=named.indexOf(unit)>=0?unit:named[0];
        else if(/\bspoons?\b|chammach/.test(q))unit=unit==='tbsp'?'tbsp':'tsp';
        else if(unit!=='piece'&&!((unit==='g'||unit==='ml')&&n>=20))ok=false;   /* a unit he never named */
        ok=ok&&mxSays(q,n);
      }
      const tpl=raw.kind==='usual'&&usual.find(t=>String(t.name).trim().toLowerCase()===low);
      if(tpl){
        const m=ok&&(unit==='piece'||unit==='serving')?n:1,tot=k=>sum(tpl.items||[],i=>+i[k]||0)*m;
        items.push({key,name:tpl.name,kind:'usual',need:[],adds:[],n:m,tot:{kcal:tot('kcal'),p:tot('p'),c:tot('c'),f:tot('f')}});return;
      }
      const st=tea?'':mxStaple(raw),row=st&&STAPLES[st];
      const it={key,name:raw.name,kind:row?row[4]:(raw.kind==='usual'?'cooked':raw.kind),need:[],adds:[],bad:raw.kind==='usual'?!row&&(!(raw.per100.kcal>0)||mxBad(Object.assign({},raw,{kind:'cooked'}))):mxBad(raw),grams:0,n:1,unit,size:''};
      if(tea){it.kind='drink';it.bad=false}
      let h=tea?BLACK:row?{kcal:row[0],p:row[1],c:row[2],f:row[3]}:raw.per100;
      if(it.bad)h={kcal:0,p:0,c:0,f:0};
      else if(!tea&&!row&&it.kind!=='raw'&&it.kind!=='packaged'){const sm=4*h.p+4*h.c+9*h.f;if(sm>h.kcal*1.05)h=Object.assign({},h,{kcal:mxR(sm,10)})}
      it.per100=h;
      /* his stated weight: the quote has to carry the number */
      const sq=mxFound(raw.size.quote,said,hasPhoto),sg=raw.size.grams,own=sg>=1&&sg<=5000&&(sq==='photo'||(!!sq&&/\d|half|quarter/.test(sq)&&mxSays(sq,sg)))?sg:0;
      let answered=false;
      if(!ok){
        const id='count:'+key,a=ans[id];
        if(a){n=a.n;unit=a.unit;ok=true;answered=true}
        else if(own&&unit!=='piece'){n=1;unit='serving';ok=true}
        else{
          const chip=(v,u,label)=>({label,v:{n:v,unit:u}});
          const opt=unit==='piece'?[1,2,3,4].map(v=>chip(v,'piece',String(v))):it.kind==='drink'?[100,200,250,300].map(v=>chip(v,'ml',v+' ml')):LOOSE.indexOf(it.kind)>=0?[25,50,100].map(v=>chip(v,'g',v+' g')):[chip(0.5,'katori','½ katori'),chip(1,'katori','1 katori'),chip(2,'katori','2 katori'),chip(100,'g','100 g')];
          const box=unit==='piece'?'piece':it.kind==='drink'?'ml':'g';
          ask(it,{id,type:'count',text:box==='piece'?mxMany(mxKey(raw.name),low):'How much '+low+'?',options:opt,box,boxLabel:box==='piece'?'pieces':box});
        }
      }
      it.n=ok?n:1;it.unit=unit;
      /* a weight he gave for roti is cooked weight, unless he said it is atta */
      if(st===ROTI){
        const dry=clauses.some(c=>/\b(atta|aata|flour|dry)\b/.test(c.t)&&(mxNames(mxToks(c.t),raw.name)||!names.some(x=>mxNames(mxToks(c.t),x))));
        if(!dry&&((ok&&unit==='g')||(own&&!answered&&['g','ml','tsp','tbsp'].indexOf(unit)<0)))it.per100=h=ROTI_COOKED;
      }
      const cnt=it.n,ug=raw.unit_grams>0&&raw.unit_grams<=2000?raw.unit_grams:0;
      const small=ug&&!it.bad&&!tea&&h.kcal*ug*cnt/100<60;
      const each=(g,txt)=>{it.each=g;it.grams=g*cnt;it.size=txt||''};
      if(!ok&&unit!=='piece'){it.grams=0}   /* a unit Max assumed: nothing to size until he says how much */
      else if(unit==='g'||unit==='ml'){it.grams=cnt}
      else if(unit==='tsp'||unit==='tbsp')it.grams=cnt*(unit==='tsp'?5:15);
      else if(own&&!answered)each(own);
      else if((unit==='katori'||SIZEU.indexOf(unit)>=0)&&(unit==='plate'||LOOSE.indexOf(it.kind)>=0)){
        /* asked and remembered per food, in grams: "bhujia bowl" never mixes with a piece size */
        const pk=mxKey(raw.name)+' '+unit,id='food:'+pk,a=ans[id],v=+pieces[pk]||0;
        if(v)each(v,'your '+unit+' of '+low+', '+v+' g');
        else if(a)each(a.g,(a.remember?'your ':'')+unit+' of '+low+', '+a.g+' g');
        else if(small){each(ug);it.size='counted as about '+Math.round(it.grams)+' g'}
        else{
          const opt=ug?[...new Set([0.75,1,1.4].map(m=>Math.max(5,Math.round(ug*m/5)*5)))]:[];
          ask(it,{id,type:'size',unit,food:pk,text:'How big is one '+unit+' of '+low+'?',options:opt.map(x=>({label:x+' g',v:{g:x}})),box:'g',boxLabel:'g'});
        }
      }
      else if(unit==='katori'){const v=+sizes.katori||150;each(v,(sizes.katori?'your ':'')+'katori, '+v+' g')}
      else if(SIZEU.indexOf(unit)>=0){
        const id='size:'+unit,u=sizeMl(unit)?'ml':'g',v=+sizes[unit]||0,a=ans[id];
        if(v)each(v,'your '+unit+', '+v+' '+u);
        else if(a)each(a.g,(a.remember?'your ':'')+unit+', '+a.g+' '+u);
        else if(small){each(ug);it.size='counted as about '+Math.round(it.grams)+' g'}
        else ask(it,{id,type:'size',unit,food:'',text:'How big is your '+unit+'?',options:SIZEOPT[unit].map(x=>({label:x+' '+u,v:{g:x}})),box:u,boxLabel:u});
      }else if(unit==='piece'){
        const pk=mxKey(raw.name),id='piece:'+pk,a=ans[id],v=+pieces[pk]||0,roti=st===ROTI;
        if(v)each(v,'your size, '+v+' g'+(roti?' atta':'')+' each');
        else if(a)each(a.g,(a.remember?'your size, ':'')+a.g+' g'+(roti?' atta':'')+' each');
        else if(small){each(ug);it.size='counted as about '+Math.round(it.grams)+' g'}
        else{
          const g5=m=>Math.max(5,Math.round(ug*m/5)*5);
          const opt=roti?[['Small',20],['Mess size',25],['Large',35]]:ug?[['Small',g5(0.75)],['Medium',g5(1)],['Large',g5(1.4)]]:[];
          const u=tea?'ml':'g';
          ask(it,{id,type:'piece',food:pk,text:mxBig(pk,low),hint:roti?'Grams of atta in one.':'',options:opt.map(o=>({label:o[0]+' · '+o[1]+' '+u,v:{g:o[1]}})),box:u,boxLabel:roti?'g atta':u});
        }
      }else it.grams=0;
      /* added fat and sugar: only what he said */
      const times=aq=>/\beach\b/.test(aq)?cnt:1;
      raw.adds.forEach(x=>{
        const w=x.what,aq=mxFound(x.quote,said,false);
        if(!ADDS[w]||!aq||!ADDW[w].test(aq))return;
        if(new RegExp('\\b(no|without) '+w+'\\b').test(aq)||(w==='oil'&&(noOil||!ADDW.oil.test(aq.replace(NOOIL,' ')))))return;
        let t=x.tsp;
        if(t!=null&&!(t>0&&t<=30&&mxSays(aq,t)))t=null;
        if(t==null){
          const id='add:'+key+':'+w,a=ans[id];
          if(a)t=a.tsp;
          else{ask(it,{id,type:'add',text:'How much '+w+' in the '+low+'?',hint:/\beach\b/.test(aq)?'':'In total, for all of it.',options:[1,2,3].map(v=>({label:v+' tsp',v:{tsp:v}})),box:'tsp',boxLabel:/\beach\b/.test(aq)?'tsp in each':'tsp in all'});return}
        }
        it.adds.push({what:w,tsp:mxR(t*times(aq),100)});
      });
      const fatSaid=it.adds.some(a=>a.what!=='sugar')||it.need.some(x=>/^add:.*:(oil|ghee|butter)$/.test(x));
      if(it.kind==='cooked'&&!opts.noOil&&!noOil&&!fatSaid){
        const id='oil:'+key,a=ans[id];
        if(a){const t=a.per?a.tsp*it.grams/150:a.tsp;if(t>0)it.adds.unshift({what:'oil',tsp:mxR(t,10)})}
        else ask(it,{id,type:'oil',text:'Oil in the '+low+'?',hint:'Per katori (150 g). The app scales it to your amount.',options:[['None',0],['Light · 1 tsp',1],['Oily · 2 tsp',2],['Very oily · 3 tsp',3]].map(o=>({label:o[0],v:{tsp:o[1],per:true}})),box:'tsp',boxLabel:'tsp in all'});
      }
      if(tea){
        const words=drinks.said[ix],none=NOMILK.test(words),m=words.match(/(\d+(?:\.\d+)?) ml (?:of )?(?:(?:toned|full cream|cow|hot) )?(?:milk|doodh|dudh)\b(?! (?:wali |wala )?(?:tea|chai|coffee|kaapi))|\b(?:milk|doodh|dudh) (\d+(?:\.\d+)?) ml\b/);
        const share=ml=>it.grams>0?Math.min(1,ml/it.grams):0;
        const id='milk:'+key,a=ans[id];
        it.brew=tea;it.milk=0;
        if(!none){
          if(m)it.milk=share(+(m[1]||m[2])*(/\beach\b/.test(words)?cnt:1));
          else if(a)it.milk=a.ml!=null?share(a.ml):a.share;
          else{
            const opt=[['None',0],['A little · 25%',0.25],['Half · 50%',0.5],['All milk · 100%',1]].filter(o=>o[1]||!MILKW.test(words));
            ask(it,{id,type:'milk',text:'Milk in the '+low+'?',hint:'Toned milk. The share of the drink that is milk.',options:opt.map(o=>({label:o[0],v:{share:o[1]}})),box:'ml',boxLabel:'ml milk'});
          }
        }
      }
      if(!row&&!it.bad&&!tea)it.fig=Math.round(h.kcal);
      items.push(it);
    });
    items.forEach(it=>Object.assign(it,mxCalc(it)));
    return {items,asks,note:r.note,saveName:r.saveName};
  }
  const mxFmt=v=>String(mxR(v,10));
  /* numbers and the working line for one item; ed = what he typed in Edit (typed kcal or macros win) */
  function mxCalc(it,ed){
    ed=ed||{};
    const has=v=>v!=null&&String(v).trim()!==''&&mxNum(v)>=0,name=it.name.charAt(0).toLowerCase()+it.name.slice(1);
    let v,line,calc,grams=it.grams,oil=0,oilName='oil';
    if(it.kind==='usual'){
      v={kcal:it.tot.kcal,p:it.tot.p,c:it.tot.c,f:it.tot.f};
      line=(it.n!==1?mxFmt(it.n)+' x ':'')+'usual';calc='saved usual meal';
    }else{
      const fats=it.adds.filter(a=>a.what!=='sugar');
      if(fats.length)oilName=fats[0].what;
      oil=has(ed.o)?mxNum(ed.o):mxR(sum(fats,a=>a.tsp),100);
      const adds=(has(ed.o)?(oil>0?[{what:oilName,tsp:oil}]:[]):fats).concat(it.adds.filter(a=>a.what==='sugar'));
      if(has(ed.g))grams=mxNum(ed.g);
      const h=it.per100,u=it.unit==='ml'||it.kind==='drink'?'ml':'g';
      v={kcal:h.kcal*grams/100,p:h.p*grams/100,c:h.c*grams/100,f:h.f*grams/100};
      const gt=it.each&&!has(ed.g)&&it.n!==1&&it.unit==='piece'?mxFmt(it.n)+' x '+mxFmt(it.each)+' '+u:mxFmt(grams)+' '+u;
      const milk=it.milk?mxR(grams*it.milk,10):0;
      if(milk){
        /* that share of the drink is toned milk, the rest black */
        const M=STAPLES['Milk toned'],rest=mxR(grams-milk,10);
        v={kcal:(M[0]*milk+h.kcal*rest)/100,p:(M[1]*milk+h.p*rest)/100,c:(M[2]*milk+h.c*rest)/100,f:(M[3]*milk+h.f*rest)/100};
        calc=gt+' '+name+': '+mxFmt(milk)+' ml milk '+Math.round(M[0]*milk/100)+(rest?' + '+mxFmt(rest)+' ml '+it.brew+' '+Math.round(h.kcal*rest/100):'');
      }else calc=gt+' '+name+(adds.length?' ':' = ')+Math.round(v.kcal);
      adds.forEach(a=>{const x=ADDS[a.what];v.kcal+=x[0]*a.tsp;v.c+=x[1]*a.tsp;v.f+=x[2]*a.tsp;calc+=' + '+mxFmt(a.tsp)+' tsp '+a.what+' '+Math.round(x[0]*a.tsp)});
      calc+=(adds.length||milk?' = '+Math.round(v.kcal):'');
      line=gt+(milk?', '+mxFmt(milk)+' ml milk':'')+adds.map(a=>', '+mxFmt(a.tsp)+' tsp '+a.what).join('');
    }
    v={kcal:Math.round(v.kcal),p:mxR(v.p,10),c:mxR(v.c,10),f:mxR(v.f,10)};
    if(it.bad){v={kcal:'',p:'',c:'',f:''};calc='Max gave numbers that cannot be right. Fill in kcal yourself.'}
    let mine=false;['kcal','p','c','f'].forEach(k=>{const e=ed[k==='kcal'?'k':k];if(e!=null){v[k]=has(e)?mxNum(e):'';mine=true}});
    if(mine)calc='your number';
    return Object.assign(v,{portion:line,calc,oil,oilName,g:grams,mine});
  }
  /* the card's items as they stand now, including his edits */
  const mxSig=it=>it.kind==='usual'?'usual':it.portion;
  const mxEd=(e,it)=>{const d=e.ed[it.key];return d&&d.sig===mxSig(it)?d:null};
  const mxShown=e=>(e.items||[]).map(it=>Object.assign({},it,mxCalc(it,mxEd(e,it)),{key:it.key}));
  const mxSaid=e=>[e.asked].concat(e.fixes).filter(Boolean).join('. ');
  function mxRe(e){
    if(!e.reply)return;
    const P=mxPlan(e.reply,mxSaid(e),C().mxSizes||{},e.nph>0,{answers:e.answers,removed:e.removed,msgs:[e.asked].concat(e.fixes)});
    e.items=P.items;e.asks=P.asks;e.note=P.note;e.saveName=e.saveName||P.saveName||(P.items[0]||{}).name||'';
  }
  /* what he actually wrote and answered, kept with the meal */
  const mxWords=e=>[mxSaid(e)].concat(Object.values(e.answers).map(a=>a.said).filter(Boolean)).filter(Boolean).join(' · ').slice(0,300);

  function maxPrompt2(text,fix,nph){
    const now=new Date(),d=state.date,usual=(C().mealTpl||[]);
    let ut='';
    usual.some(t=>{
      const line=t.name+' (total '+Math.round(sum(t.items,i=>+i.kcal||0))+' kcal, P '+mxR(sum(t.items,i=>+i.p||0),10)+', C '+mxR(sum(t.items,i=>+i.c||0),10)+', F '+mxR(sum(t.items,i=>+i.f||0),10)+') = '+t.items.map(i=>i.name+(i.portion?' ('+i.portion+')':'')).join('; ')+'\n';
      if(ut.length+line.length>9000)return true;ut+=line;return false;
    });
    let fx='';
    if(fix&&fix.items){
      fx='You already read this meal as: '+JSON.stringify(fix.items.map(i=>({name:i.name,read:i.portion}))).slice(0,2500)+'\nHe says it is not right. His corrections, oldest first: '+fix.fixes.map(x=>'"'+x+'"').join(' ').slice(0,1200)+'\n'+
        (fix.removed.length?'He removed these, leave them out: '+fix.removed.join(', ').slice(0,300)+'\n':'')+'Return the whole corrected list. Keep the same names for the same foods. A quote may come from the first message or from a correction.\n';
    }
    return 'You are Max, a meal-logging agent inside a personal tracker. The user is an Indian vegetarian (dairy yes, no eggs) who eats college hostel mess food and home food. You READ and NAME the food he ate. You do not guess amounts: the app checks every amount against his exact words, asks him for what is missing and does the arithmetic. Today is '+todayStr()+(d!==todayStr()?' and he is logging for '+d:'')+', the time is '+pad(now.getHours())+':'+pad(now.getMinutes())+'.\n\n'+
      'His usual meals (when he says "my usual breakfast" or similar):\n'+(ut||'(none saved yet)\n')+'\n'+
      (nph?'He attached '+nph+' photo'+(nph===1?'':'s')+' of the plate. Use them together with the text. For an amount or size that you read from the photo and not from his words, the quote is "photo".\n\n':'')+
      'What he says he ate: '+(String(text||'').slice(0,2500)||'(see the photo)')+'\n'+fx+'\n'+
      mxShape()+
      'If he names one of his usual meals, return it as ONE item with kind "usual", that usual meal\'s exact name and its total kcal, p, c and f (shown in brackets above), not its separate ingredients. Never refuse. If the text is not about food, return "items":[] and say so in "note".';
  }
  function mxShape(){
    return 'Reply with strict JSON only, in this shape: {"items":[{"name":"","kind":"raw|plain|cooked|fried|packaged|drink|usual","base":"exact name of a STAPLES line, or empty","amount":{"n":2,"unit":"piece|g|ml|katori|bowl|plate|glass|cup|scoop|tsp|tbsp|serving","quote":"his exact words for the amount, or empty"},"size":{"grams":0,"quote":"his exact words for the size or weight, or empty"},"unit_grams":0,"per100":{"kcal":0,"p":0,"c":0,"f":0},"adds":[{"what":"oil|ghee|butter|sugar","tsp":null,"quote":"his exact words"}],"kcal":0,"p":0,"c":0,"f":0}],"note":"one short line","save_name":"suggested usual-meal name or empty"}\n'+
      'Rules: one item per food or drink. Never add oil, ghee, butter, sugar, milk, a side dish or a portion he did not mention; leave the quote empty instead of guessing.\n'+
      '"amount": the quote is copied letter for letter from his words and includes the number and the unit word he used (for example "2 katori", "a bowl of", "half a"). If he gave no amount, the quote is empty.\n'+
      '"size": only if he said a weight or volume for one unit (for example "250 ml bowl"); otherwise grams 0 and an empty quote.\n'+
      '"unit_grams": your typical grams for ONE unit. It is only a suggestion offered to him.\n'+
      '"per100": per 100 g, WITHOUT any added oil, ghee, butter or sugar for kinds raw, plain, cooked and drink; for fried and packaged it is the food as eaten.\n'+
      '"adds": only what he said, with his words as the quote. If he did not say how much, tsp is null.\n'+
      '"kcal", "p", "c", "f": totals, used only for kind "usual".\n'+
      'Idli, dosa, poha, upma and all sabzi, dal and gravies are kind "cooked". Rice, phulka, roti and bread are kind "plain". Any dry or light food you would shake out of a packet (namkeen, chips, bhujia, popcorn, makhana, cereal, biscuits, sweets) is kind "packaged", even if loose. Fruit, salad, nuts and seeds are kind "raw".\n'+
      'For tea and coffee, never include milk in per100; the app asks about milk.\n'+
      'STAPLES (use the exact name in "base" when the food is one of these): '+Object.keys(STAPLES).join(' | ')+'.\n';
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
  window.bodyMax={clean:mxClean,fresh:mxNew,prompt:maxPrompt2,down:mxDown,mxPlan,staples:STAPLES};   // read-only helpers for checks
  /* numbers that cannot be right: ask Max once more, keep whichever reply has fewer of them */
  async function mxCall(prompt,opts){
    const bad=r=>mxClean(r).items.filter(mxBad).length;
    const a=await state.sampleFn.json(prompt,opts);if(!bad(a))return a;
    try{const b=await state.sampleFn.json(prompt,opts);return mxClean(b).items.length&&bad(b)<bad(a)?b:a}catch(err){return a}
  }
  async function askMax(text){
    const e=state.mx;if(e.busy)return;
    const ph=state.photos.files.slice();
    if(!String(text).trim()&&!ph.length){e.msg='Tell Max what you ate first.';render();return}
    if(!state.sampleFn){e.msg='Sign in to cloud sync (Settings) to use Max.';render();return}
    /* asking again about the very same words keeps the link to the Wispr meal he is answering */
    const link=e.wq&&String(text).trim()===String(e.asked).trim()?{qid:e.qid,wq:true}:null;
    Object.assign(e,mxNew(),{busy:true,text,asked:text,nph:ph.length},link);render();
    try{
      const r=await mxCall(maxPrompt2(text,null,ph.length),ph.length?{images:ph}:{});
      const c=mxClean(r);
      if(!c.items.length)e.msg=c.note||'Max did not find any food in that. Try describing the meal.';
      else{e.reply=c;mxRe(e)}
    }catch(err){e.msg=mxErr(err);e.later=mxDown(err)&&!!String(text).trim()}
    e.busy=false;render();
  }
  async function mxFix(){
    const e=state.mx,fix=String(e.fix||'').trim().slice(0,300);if(e.busy||!e.reply)return;
    if(!fix){e.msg='Say what is wrong first.';render();return}
    if(!state.sampleFn){e.msg='Sign in to cloud sync (Settings) to use Max.';render();return}
    const ph=state.photos.files.slice(),fixes=e.fixes.concat(fix);
    e.busy=true;e.msg='';render();
    try{
      const r=await mxCall(maxPrompt2(e.asked,{items:mxShown(e),fixes,removed:Object.keys(e.removed)},ph.length),ph.length?{images:ph}:{});
      const c=mxClean(r);
      if(!c.items.length)e.msg=c.note||'Max could not work that correction out. Try saying it another way.';
      else{e.reply=c;e.fixes=fixes;e.fix='';e.nph=ph.length;e.saveName='';mxRe(e)}
    }catch(err){e.msg=mxErr(err)}
    e.busy=false;render();
  }
  const mxTot=its=>its.reduce((a,i)=>({k:a.k+(mxNum(i.kcal)||0),p:a.p+(mxNum(i.p)||0),c:a.c+(mxNum(i.c)||0),f:a.f+(mxNum(i.f)||0)}),{k:0,p:0,c:0,f:0});
  const mxTotTxt=t=>Math.round(t.k)+' kcal · P '+Math.round(t.p)+' · C '+Math.round(t.c)+' · F '+Math.round(t.f);
  const mxMac=i=>i.kcal===''?'':'P '+mxFmt(+i.p||0)+' g · C '+mxFmt(+i.c||0)+' g · F '+mxFmt(+i.f||0)+' g';
  function mxAsksHtml(e){
    return '<div class="sep"></div><h3 class="mxh">Max needs to know</h3><form data-form="mxans" class="stack" novalidate>'+e.asks.map(a=>{
      const d=e.draft[a.id]||{},miss=e.missed&&!mxAnswer(a,d);
      return '<div class="pend mxask'+(miss?' miss':'')+'" data-ask="'+esc(a.id)+'"><p class="mxt"><b>'+esc(a.text)+'</b></p>'+
        (a.type==='size'&&!a.food?'<p class="muted mxs">For '+esc(a.foods.join(', ').toLowerCase())+'.</p>':'')+(a.hint?'<p class="muted mxs">'+esc(a.hint)+'</p>':'')+
        (a.options.length?'<div class="chips">'+a.options.map((o,i)=>'<button class="chip" type="button" data-act="mxchip" data-i="'+i+'" aria-pressed="'+(d.i===i)+'">'+esc(o.label)+'</button>').join('')+'</div>':'')+
        '<label class="mxother"><span>Something else</span><input type="number" min="0" step="any" inputmode="decimal" data-mxbox value="'+esc(d.box||'')+'" aria-label="'+esc(a.text+' '+a.boxLabel)+'"><span>'+esc(a.boxLabel)+'</span></label>'+
        (a.type==='size'||a.type==='piece'?'<label class="chip mxrem"><input type="checkbox" data-mxrem'+(d.rem===false?'':' checked')+'>Remember this</label>':'')+
        (miss?'<p class="mxs mxwarn" role="alert">Answer this one too.</p>':'')+'</div>';
    }).join('')+'<div class="row wrap"><button class="btn pri" type="submit">Done</button></div></form>';
  }
  function mxItemHtml(e,i,n,logged){
    const num=(nm,v,step,lab)=>'<label class="fld"><span>'+lab+'</span><input type="number" step="'+step+'" min="0" name="'+nm+n+'" value="'+esc(v)+'" inputmode="decimal"></label>';
    const open=e.open[i.key]||i.bad,d=mxEd(e,(e.items||[])[n])||{},v=(k,now)=>d[k]!=null?d[k]:now;
    return '<div class="pend mxitem" data-mxrow="'+n+'"><div class="row mxhead"><p class="mxt"><b data-mxline>'+esc(i.name+', '+i.portion)+'</b></p><button class="x" type="button" data-act="mxdrop" data-k="'+esc(i.key)+'" aria-label="Remove '+esc(i.name)+'">×</button></div>'+
      '<p class="mxnums"><span class="mxk mono" data-mxk>'+(i.kcal===''?'?':i.kcal)+'</span> <span class="muted">kcal</span> <span class="muted mono" data-mxm>'+mxMac(i)+'</span></p>'+
      '<p class="muted mxs" data-mxcalc>'+esc(i.calc)+'</p>'+
      (i.size?'<p class="muted mxs">'+esc(i.size)+'</p>':'')+
      (i.fig!=null?'<p class="muted mxs" data-mxfig'+(i.mine?' hidden':'')+'>Max\'s figure: '+i.fig+' kcal per 100 '+(i.unit==='ml'||i.kind==='drink'?'ml':'g')+'</p>':'')+
      (logged[i.name.toLowerCase()]?'<p class="mxs mxwarn">Already logged on this day</p>':'')+
      (i.bad?'':'<div class="row wrap"><button class="btn sm ghost" type="button" data-act="mxedit" data-k="'+esc(i.key)+'" aria-expanded="'+!!open+'">'+(open?'Close edit':'Edit')+'</button></div>')+
      (open?'<div class="fgrid mxgrid">'+(i.kind==='usual'?'':num('g',v('g',mxFmt(i.g)),'any',i.unit==='ml'||i.kind==='drink'?'ml':'Grams')+num('o',v('o',mxFmt(i.oil)),'any','tsp '+esc(i.oilName)))+num('k',v('k',i.kcal),'any','kcal')+num('p',v('p',i.p),'any','P g')+num('c',v('c',i.c),'any','C g')+num('f',v('f',i.f),'any','F g')+'</div>':'')+'</div>';
  }
  function maxCard(){
    const e=state.mx,ai=!!state.sampleFn;
    let o='<section class="card" data-max><h2>Max<small>your meal agent</small></h2>';
    o+='<form class="stack" data-form="mxask"><label class="fld"><textarea id="mxtext" name="text" aria-label="Tell Max what you ate" placeholder="Tell Max what you ate, with amounts: 2 rotis, 1 katori dal, 150 g rice" style="min-height:76px"'+(e.busy?' disabled':'')+'>'+esc(e.text||'')+'</textarea></label>'+(ai?photoUi():'')+
      '<div class="row wrap"><button class="btn pri" type="submit"'+(e.busy?' disabled':'')+'>'+(e.busy?'Max is thinking…':'Ask Max')+'</button>'+((e.reply||e.msg)&&!e.busy?'<button class="btn ghost" type="button" data-act="mxclear">Clear</button>':'')+
      '<button class="mxlink" type="button" data-act="mxsizes">My sizes</button></div></form>';
    if(e.msg)o+='<p role="status" style="color:var(--warn);font-size:13px;margin:12px 0 0">'+esc(e.msg)+'</p>';
    if(e.later&&!e.busy)o+='<div class="row wrap" style="margin-top:8px"><button class="btn pri" type="button" data-act="mxqsave">Save for later</button></div><p class="muted" style="font-size:12px;margin:6px 0 0">Your words are kept. Max will estimate it when he is back, and you tap to confirm.</p>';
    if(e.items&&e.asks.length)o+=mxAsksHtml(e);
    else if(e.items){
      const list=mxShown(e),logged={};entriesOn(state.date,'meal').forEach(m=>{logged[String(m.name||'').toLowerCase()]=1});
      o+='<div class="sep"></div><h3 class="mxh">Here is what I understood</h3><p class="mono mxs" id="mxtot">'+mxTotTxt(mxTot(list))+'</p>'+(e.note?'<p class="muted mxs">'+esc(e.note)+'</p>':'')+
        '<form data-form="mxlog" class="stack" style="margin-top:12px" novalidate>'+list.map((i,n)=>mxItemHtml(e,i,n,logged)).join('')+
        (!list.length?'<p class="muted mxs">Nothing left to log.</p>':e.saveOpen?'<label class="fld"><span>Name for your usual meal</span><input type="text" name="sname" value="'+esc(e.saveName)+'" maxlength="60"></label><div class="row wrap"><button class="btn pri" type="submit" data-save="1">Log + save</button><button class="btn ghost" type="button" data-act="mxsavecancel">Back</button></div>'
          :'<div class="row wrap"><button class="btn pri" type="submit">Log to '+esc(dlabel(state.date))+'</button><button class="btn" type="button" data-act="mxsaveopen">Log + save as usual</button></div>')+'</form>';
    }
    if(e.reply)o+='<form data-form="mxfix" class="mxfix"><input type="text" name="fix" maxlength="300" value="'+esc(e.fix)+'" placeholder="Not right? Tell Max" aria-label="Not right? Tell Max" autocomplete="off"><button class="btn" type="submit"'+(e.busy?' disabled':'')+'>'+(e.busy?'Fixing…':'Fix it')+'</button></form>';
    return o+'</section>';
  }
  /* one question's answer from what is tapped or typed; null while unanswered */
  function mxAnswer(a,d){
    const box=d&&d.box!=null&&String(d.box).trim()!==''?mxNum(d.box):NaN;
    let v=null;
    if(d&&d.i!=null&&a.options[d.i])v=Object.assign({},a.options[d.i].v,{said:a.text+' '+a.options[d.i].label});
    else if(box>=0&&box<=5000&&(box>0||a.type==='oil'||a.type==='milk')){
      v=a.type==='milk'?{ml:box}:a.type==='count'?{n:box,unit:a.box}:a.type==='size'||a.type==='piece'?{g:box}:box<=30?{tsp:box}:null;
      if(v)v.said=a.text+' '+box+' '+a.boxLabel;
    }
    if(v&&(a.type==='size'||a.type==='piece'))v.remember=d.rem!==false;
    return v;
  }
  /* sizes live in config.mxSizes. Written whole, because saveCfg replaces the key; removed ones become 0. */
  const mxSizesNow=()=>{const z=C().mxSizes||{};return Object.assign({},z,{pieces:Object.assign({},z.pieces)})};
  function mxDone(){
    const e=state.mx,got={};
    for(const a of e.asks){const v=mxAnswer(a,e.draft[a.id]);if(!v){e.missed=true;render();const el=document.querySelector('[data-max] .mxask.miss');if(el)el.scrollIntoView({block:'center'});return}got[a.id]=v}
    const z=mxSizesNow();let save=false;
    e.asks.forEach(a=>{const v=got[a.id];if(!v.remember)return;save=true;if(a.food)z.pieces[a.food]=v.g;else z[a.unit]=v.g});
    Object.assign(e.answers,got);e.draft={};e.missed=false;
    if(save)saveCfg({mxSizes:z});
    mxRe(e);render();
  }
  /* a per-food key "bhujia bowl" reads "Bowl of bhujia" */
  const mxFoodName=k=>{const m=k.match(/^(.+) (katori|bowl|plate|glass|cup|serving|scoop)$/),t=m?m[2]+' of '+m[1]:k;return t.charAt(0).toUpperCase()+t.slice(1)};
  const SIZEN=['katori','bowl','glass','cup','serving','scoop'];
  function mxSizesSheet(){
    const z=C().mxSizes||{},pc=Object.keys(z.pieces||{}).filter(k=>+z.pieces[k]);
    const row=(attr,label,v,unit,ph)=>'<div class="mxsz" data-mxsz><span>'+esc(label)+'</span><input type="number" min="0" step="any" inputmode="decimal" '+attr+' value="'+esc(v||'')+'" placeholder="'+ph+'" aria-label="'+esc(label+' in '+unit)+'"><span class="muted">'+unit+'</span><button class="x" type="button" data-act="mxszdel" aria-label="Remove '+esc(label)+'">×</button></div>';
    sheet('<h2>My sizes</h2><p class="muted mxs">Max uses these without asking. Empty means he asks you.</p><form class="stack" data-form="mxsizes" novalidate>'+
      SIZEN.map(u=>row('data-u="'+u+'"',u.charAt(0).toUpperCase()+u.slice(1),z[u],sizeMl(u)?'ml':'g',u==='katori'?'150':'not set')).join('')+
      (pc.length?'<p class="mxt"><b>For one food</b></p>'+pc.map(k=>row('data-pc="'+esc(k)+'"',mxFoodName(k),z.pieces[k],'g','not set')).join(''):'')+
      '<div class="row wrap"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
    try{document.activeElement.blur()}catch(e){}
  }
  function mxSizesSave(f){
    const z=mxSizesNow(),val=el=>{const v=mxNum(el.value);return v>0&&v<=5000?v:0};
    f.querySelectorAll('input[data-u]').forEach(el=>{const v=val(el);if(v||z[el.dataset.u])z[el.dataset.u]=v});
    f.querySelectorAll('input[data-pc]').forEach(el=>{z.pieces[el.dataset.pc]=val(el)});
    const old=mxSizesNow();saveCfg({mxSizes:z});closeSheet();
    const e=state.mx;if(e.reply){e.answers=Object.fromEntries(Object.entries(e.answers).filter(([k])=>!/^(size|piece|food):/.test(k)));mxRe(e)}
    toast('Sizes saved',{undo:()=>{const back=Object.assign({},old);Object.keys(z).forEach(k=>{if(k!=='pieces'&&!(k in back))back[k]=0});Object.keys(z.pieces).forEach(k=>{if(!(k in back.pieces))back.pieces[k]=0});saveCfg({mxSizes:back});if(state.mx.reply)mxRe(state.mx);render()}});
    render();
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
  function recipePrompt(name,text){
    return 'You are Max, a nutrition agent inside a personal tracker. The user is an Indian vegetarian (dairy yes, no eggs). You READ and NAME the ingredients. You do not guess amounts: the app checks every amount against his exact words and does the arithmetic.\n\n'+
      'These are the ingredients of ONE recipe called "'+name+'", which he will save as a usual meal: '+String(text).slice(0,2500)+'\n\n'+
      mxShape()+'Keep the order he gave them. Never refuse. If the text is not food, return "items":[] and say so in "note".';
  }
  async function nuAsk(){
    const n=state.nu;nuRead();if(n.busy)return;
    if(!n.name.trim()){nuMsg('Give the meal a name first.');return}
    if(!n.text.trim()){nuMsg('Say what goes in it, with amounts.');return}
    if(!state.sampleFn){nuMsg('Sign in to cloud sync (Settings) to use Max, or fill the rows by hand.');return}
    n.busy=true;n.msg='';n.note='';nuSheet();
    try{
      const c=mxPlan(await mxCall(recipePrompt(n.name.trim(),n.text.trim()),{}),n.text.trim(),C().mxSizes||{},false,{noOil:true,usual:[]});
      if(!c.items.length)n.msg=c.note||'Max did not find any food in that. Try listing the ingredients with amounts.';
      else{
        const miss=i=>i.bad||i.need.length>0;
        n.rows=c.items.map(i=>miss(i)?{name:i.name,portion:'',kcal:'',p:'',c:'',f:''}:{name:i.name,portion:i.portion,kcal:i.kcal,p:i.p,c:i.c,f:i.f});
        n.note=c.note;
        const names=c.items.filter(miss).map(i=>i.name);
        if(names.length)n.msg='Amount needed for: '+names.join(', ')+'. Add it to the text and ask again, or fill the row by hand.';
      }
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
  function mxqPrompt(q){const sd=state.date;state.date=q.date||sd;try{return maxPrompt2(q.text,null,0)}finally{state.date=sd}}
  /* ---- meals from Wispr (via:'wispr'): read from any tab, logged by themselves only when nothing is open ---- */
  let mxqHold=0;                    /* Max down: leave every Wispr meal waiting until then */
  const MXQ_WAIT=10*60*1000;
  /* meal n of a waiting entry has the same id on every device. A deleted one stays deleted unless he taps Log himself. */
  function mxqPut(from,n,doc,tapped){
    const id=wlId(from+'|m'+n);
    if(state.entries.some(x=>x.id===id)||(!tapped&&LD.raw('entries',id)))return null;
    state.entries.push({id,...doc,from,ts:Date.now()});wSet('entries',id);return id;
  }
  const mxqRepeat=(q,items)=>{const had={};entriesOn(q.date,'meal').forEach(m=>{if(m.from!==q.id)had[String(m.name||'').trim().toLowerCase()]=1});return items.some(i=>had[String(i.name).trim().toLowerCase()])};
  const mxqDone=(i)=>!i.bad&&i.kcal!==''&&i.kcal>=0&&i.kcal<=3000&&(i.kind==='usual'||i.g>0);
  function mxqLogSelf(q,c){
    c.items.forEach((i,n)=>mxqPut(q.id,n,{type:'meal',name:i.name,portion:i.portion.slice(0,80),kcal:Math.round(i.kcal),p:+i.p||0,c:+i.c||0,f:+i.f||0,said:q.text.slice(0,300),calc:i.calc.slice(0,160),date:q.date}));
    delEntry(q.id);delete state.mxq[q.id];
  }
  async function mxqEstimate(id,auto){
    const q=state.entries.find(x=>x.id===id&&x.type==='mealq');if(!q)return;
    const s=state.mxq[id]=state.mxq[id]||{};if(s.busy)return;
    const w=q.via==='wispr',draw=()=>w&&auto?scheduleRender():render();
    if(!state.sampleFn){if(!auto){s.msg='Sign in to cloud sync (Settings) to use Max.';render()}return}
    mxqTried[id]=1;s.busy=true;s.msg='';s.items=null;s.ask=null;s.none=false;s.repeat=false;s.ready=false;s.retry=0;draw();
    try{
      const r=mxClean(await mxCall(mxqPrompt(q),{})),c=mxPlan(r,q.text,C().mxSizes||{},false);
      const now=state.entries.find(x=>x.id===id&&x.type==='mealq');
      if(w&&!now){s.busy=false;delete mxqTried[id];draw();return}   /* dismissed or logged meanwhile */
      if(!c.items.length){s.msg=c.note||'Max did not find any food in that.';s.none=true}
      else if(w){
        const open=c.asks.length||!c.items.every(mxqDone);s.repeat=!open&&mxqRepeat(now,c.items);
        if(open||s.repeat||now.held){s.ask=r;s.ready=!open&&!s.repeat}
        else{s.busy=false;mxqLogSelf(now,c);scheduleRender();return}
      }
      else if(c.asks.length||c.items.some(i=>i.bad))s.ask=r;
      else{s.items=c.items;s.note=c.note}
    }catch(err){
      s.msg=auto&&(w||mxDown(err))?'':mxErr(err);
      if(w){s.retry=Date.now()+MXQ_WAIT;if(mxDown(err)||(err&&(err.status===401||err.status===503))||/not signed in/i.test(String(err&&err.message||'')))mxqHold=s.retry}
    }
    s.busy=false;draw();
  }
  function mxqBack(snap){if(!state.entries.some(z=>z.id===snap.id)){state.entries.push(snap);wSet('entries',snap.id)}}
  function mxqAuto(){
    if(!state.sampleFn)return;
    const q=mxqList().find(x=>x.via!=='wispr'&&!mxqTried[x.id]&&!(state.mxq[x.id]||{}).busy);if(!q)return;
    setTimeout(()=>mxqEstimate(q.id,true),0);
  }
  const mxqSignedIn=()=>!!(state.sampleFn&&LD.cloud()&&LD.cloud().refresh);
  /* every few seconds, one Wispr meal at a time, once per session unless Max could not be reached */
  function mxqTick(){
    if(!wlReady())return;
    const L=mxqList().filter(x=>x.via==='wispr');
    /* already logged (by another device) but still waiting here: tidy it away */
    const gone=L.filter(q=>state.entries.some(e=>e.type==='meal'&&e.from===q.id));
    if(gone.length){gone.forEach(q=>{delEntry(q.id);delete state.mxq[q.id]});return}
    if(!mxqSignedIn()||!navigator.onLine||Date.now()<mxqHold||mxqList().some(x=>(state.mxq[x.id]||{}).busy))return;
    const q=L.find(x=>{const r=(state.mxq[x.id]||{}).retry;return r?Date.now()>=r:!mxqTried[x.id]});
    if(q)mxqEstimate(q.id,true);
  }
  setInterval(()=>{try{mxqTick()}catch(e){console.error(e)}},3000);
  addEventListener('online',()=>{mxqHold=0;Object.values(state.mxq).forEach(s=>{if(s.retry)s.retry=1})});
  /* Today: one row for each Wispr meal still waiting, among the other Wispr rows */
  window.mxqTodayRows=()=>mxqList().filter(q=>q.via==='wispr').map(q=>{
    const s=state.mxq[q.id]||{},t=todayStr(),asks=mxqSignedIn()&&s.ask;
    const what=asks?mxqWhy(s):mxqSignedIn()&&s.none?'Max found no food in it':'Waiting for Max';
    return '<div class="li pr-li wi-q nd-row" data-mxqt="'+esc(q.id)+'"><div class="m"><b>'+esc(wlSaidTxt(q.text,120))+'</b><span>'+what+(q.date&&q.date!==t?' · '+wlDShort(q.date):'')+'</span></div><div class="pr-acts">'+(asks?'<button class="btn sm pri" data-act="mxqans" data-id="'+esc(q.id)+'">'+(s.ready?'Review':'Answer')+'</button>':'')+'<button class="btn sm ghost" data-act="mxqdel" data-id="'+esc(q.id)+'">Dismiss</button></div></div>';
  });
  const mxqWhy=s=>s.repeat?'Looks already logged':s.ready?'Ready to log':'Max has a question';
  function mxqHtml(d){
    const L=mxqList().filter(q=>q.date===d);if(!L.length)return '';
    return '<div class="list" data-mxq>'+L.map(q=>{
      const s=state.mxq[q.id]||{};let o='<div class="li" data-mxqrow="'+esc(q.id)+'"><div class="m"><b>Waiting for Max</b><span style="white-space:normal">'+esc(q.text)+'</span></div>'+
        (s.items||s.ask?'':'<button class="btn sm" data-act="mxqnow" data-id="'+esc(q.id)+'"'+(s.busy?' disabled':'')+'>'+(s.busy?'Estimating…':'Estimate now')+'</button>')+'<button class="x" data-act="mxqdel" data-id="'+esc(q.id)+'" aria-label="Delete this waiting meal">×</button></div>';
      if(s.msg)o+='<p role="status" style="color:var(--warn);font-size:13px;margin:0 0 8px">'+esc(s.msg)+'</p>';
      if(s.ask)o+='<div class="pend" data-mxqask="'+esc(q.id)+'"><p class="mxt"><b>'+mxqWhy(s)+'</b></p><div class="row wrap"><button class="btn pri" data-act="mxqans" data-id="'+esc(q.id)+'">'+(s.ready?'Review':'Answer')+'</button></div></div>';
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
  const mxStop=ev=>{ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation()};
  document.addEventListener('submit',ev=>{
    const f=ev.target.closest&&ev.target.closest('[data-form="mxask"],[data-form="mxans"],[data-form="mxfix"],[data-form="mxsizes"],[data-form="mxlog"],[data-form="mxtpledit"],[data-form="nusave"]');if(!f)return;
    mxStop(ev);
    const k=f.dataset.form,e=state.mx;
    if(k==='nusave'){nuSave(f,ev.submitter);return}
    if(k==='mxask'){askMax(String(new FormData(f).get('text')||'').trim());return}
    if(k==='mxans'){mxDone();return}
    if(k==='mxfix'){e.fix=f.elements.fix.value;mxFix();return}
    if(k==='mxsizes'){mxSizesSave(f);return}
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
    if(!e.items||e.asks.length||e.busy)return;
    const rows=mxShown(e);
    if(!rows.length)return;
    const miss=rows.find(i=>!(i.kcal!==''&&i.kcal>=0&&i.kcal<=3000));
    if(miss){e.msg='Fill in kcal (0 to 3000) for '+miss.name+', or remove it.';render();return}
    const save=!!(ev.submitter&&ev.submitter.dataset.save),d=state.date,ids=[],said=mxWords(e);
    const items=rows.map(i=>({name:i.name,portion:i.portion.slice(0,80),kcal:Math.round(i.kcal),p:+i.p||0,c:+i.c||0,f:+i.f||0,calc:i.calc.slice(0,160)}));
    const q=e.qid&&state.entries.find(x=>x.id===e.qid&&x.type==='mealq'),snap=q&&{...q},kept=q&&state.mxq[q.id];
    if(e.wq&&!q){clearPhotos();state.mx=mxNew();toast('That meal is already logged or removed.',{noUndo:true});render();return}
    items.forEach((i,n)=>{const doc={type:'meal',...i,said,date:d},id=e.wq?mxqPut(q.id,n,doc,true):addEntry(doc);if(id)ids.push(id)});
    let tid=null;
    if(save){
      const nm=String((f.elements.sname||{}).value||e.saveName||'').trim()||items[0].name;tid=uid();
      saveCfg({mealTpl:[...(C().mealTpl||[]),{id:tid,name:nm,items:items.map(({calc,...x})=>x)}]});
    }
    if(snap){delEntry(snap.id);delete state.mxq[snap.id]}
    clearPhotos();state.mx=mxNew();
    toast((save?'Logged and saved as usual':(items.length===1?'Meal logged':items.length+' items logged')),{undo:()=>{ids.forEach(id=>delEntry(id));if(tid)saveCfg({mealTpl:(C().mealTpl||[]).filter(z=>z.id!==tid)});if(snap){
      /* a Wispr meal he took back is his to log again: it never logs itself after this */
      if(snap.via==='wispr'){mxqBack({...snap,held:true});if(kept)state.mxq[snap.id]=kept}else mxqBack(snap)}render()}});
    render();
  },true);
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="mxchip"],[data-act="mxedit"],[data-act="mxdrop"],[data-act="mxsizes"],[data-act="mxszdel"],[data-act="mxclear"],[data-act="mxsaveopen"],[data-act="mxsavecancel"],[data-act="mxstar"],[data-act="mxtpledit"],[data-act="mxtplrow"],[data-act="mxtpladd"],[data-act="mxtpluse"],[data-act="mxnuopen"],[data-act="mxnuask"],[data-act="tpldel"]');if(!t)return;
    const a=t.dataset.act,e=state.mx;
    if(a==='mxchip'){
      mxStop(ev);const box=t.closest('[data-ask]'),id=box.dataset.ask,d=e.draft[id]=e.draft[id]||{};
      d.i=+t.dataset.i;d.box='';box.querySelector('[data-mxbox]').value='';
      box.querySelectorAll('[data-act=mxchip]').forEach(b=>b.setAttribute('aria-pressed',b===t?'true':'false'));return;
    }
    if(a==='mxedit'){mxStop(ev);e.open[t.dataset.k]=!e.open[t.dataset.k];render();return}
    if(a==='mxdrop'){mxStop(ev);e.removed[t.dataset.k]=1;mxRe(e);render();return}
    if(a==='mxsizes'){mxStop(ev);mxSizesSheet();return}
    if(a==='mxszdel'){mxStop(ev);const r=t.closest('[data-mxsz]');r.querySelector('input').value='';r.classList.add('gone');return}
    if(a==='mxclear'){mxStop(ev);clearPhotos();state.mx=mxNew();render();return}
    if(a==='mxsaveopen'||a==='mxsavecancel'){mxStop(ev);e.saveOpen=a==='mxsaveopen';render();return}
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
    const t=ev.target.closest&&ev.target.closest('[data-act="qchipt"],[data-act="qchipr"],[data-act="mxqsave"],[data-act="mxqnow"],[data-act="mxqdel"],[data-act="mxqlog"],[data-act="mxqskip"],[data-act="mxqans"]');if(!t)return;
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
    if(a==='mxqans'){
      const w=state.mxq[id];if(!w||!w.ask)return;
      clearPhotos();state.date=q.date||state.date;
      state.mx=Object.assign(mxNew(),{text:q.text,asked:q.text,reply:w.ask,qid:id,wq:q.via==='wispr'});mxRe(state.mx);
      if(q.via==='wispr'){state.view='fuel';state.bodyView='fuel'}
      render();
      const c=document.querySelector('[data-max]');if(c)c.scrollIntoView({block:'start'});return;
    }
    if(a==='mxqdel'){
      const snap={...q},kept=q.via==='wispr'&&state.mxq[id];delEntry(id);delete state.mxq[id];
      toast('Removed',{undo:()=>{mxqBack(snap);if(kept)state.mxq[id]=kept;render()}});render();return;
    }
    if(a==='mxqskip'){delete state.mxq[id];render();return}
    if(a==='mxqlog'){
      const s=state.mxq[id];if(!s||!s.items)return;
      const snap={...q},d=q.date||state.date,ids=s.items.map(i=>addEntry({type:'meal',name:i.name,portion:i.portion.slice(0,80),kcal:i.kcal,p:i.p,c:i.c,f:i.f,said:q.text.slice(0,300),calc:i.calc.slice(0,160),date:d}));
      delEntry(id);delete state.mxq[id];
      toast(ids.length===1?'Meal logged':ids.length+' items logged',{undo:()=>{ids.forEach(x=>delEntry(x));mxqBack(snap);render()}});render();
    }
  },true);
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t)return;
    if(t.id==='mxtext'){state.mx.text=t.value;return}
    const nf=t.closest&&t.closest('[data-form="nusave"],[data-form="mxtpledit"]');
    if(nf){if(nf.dataset.form==='nusave')nuRead();tplTotUpdate(nf);return}
    if(t.name==='fix'&&t.closest('[data-form="mxfix"]')){state.mx.fix=t.value;return}
    if(t.name==='sname'){state.mx.saveName=t.value;return}
    const ab=t.closest&&t.closest('[data-form="mxans"] [data-ask]');
    if(ab){
      const id=ab.dataset.ask,d=state.mx.draft[id]=state.mx.draft[id]||{};
      if(t.hasAttribute('data-mxrem'))d.rem=t.checked;
      else if(t.hasAttribute('data-mxbox')){d.box=t.value;d.i=null;ab.querySelectorAll('[data-act=mxchip]').forEach(b=>b.setAttribute('aria-pressed','false'))}
      return;
    }
    const row=t.closest&&t.closest('[data-form="mxlog"] [data-mxrow]');
    if(row&&t.name)mxTyped(row,t);
  });
  /* an Edit box changed: recalculate that item in place, so the cursor stays put */
  function mxTyped(row,t){
    const e=state.mx,n=+row.dataset.mxrow,it=(e.items||[])[n];if(!it)return;
    const key=t.name.slice(0,-String(n).length),d=mxEd(e,it)||{sig:mxSig(it)};
    d[key]=t.value;
    if(key==='g'||key==='o'){if(t.value.trim()==='')delete d[key];delete d.k;delete d.p;delete d.c;delete d.f}
    e.ed[it.key]=d;
    const v=mxCalc(it,d),q=s=>row.querySelector(s);
    q('[data-mxline]').textContent=it.name+', '+v.portion;q('[data-mxk]').textContent=v.kcal===''?'?':v.kcal;
    q('[data-mxm]').textContent=mxMac(v);q('[data-mxcalc]').textContent=v.calc;
    const fig=q('[data-mxfig]');if(fig)fig.hidden=v.mine;
    [['k',v.kcal],['p',v.p],['c',v.c],['f',v.f]].forEach(([k,x])=>{const el=q('input[name='+k+n+']');if(el&&el!==t&&d[k]==null)el.value=x});
    const tot=document.getElementById('mxtot');if(tot)tot.textContent=mxTotTxt(mxTot(mxShown(e)));
  }
  /* Enter in an Edit box must not log the meal */
  document.addEventListener('keydown',ev=>{const t=ev.target;if(ev.key==='Enter'&&t&&t.type==='number'&&t.closest('[data-form="mxlog"]'))ev.preventDefault()},true);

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
