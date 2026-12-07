/* Body section: Train and Fuel. Hero, segment, then standard and quiet cards. See DESIGN.md.
   Train composes the existing card markup from the old vTrain (sets, rest timer, notes, PRs, library).
   Fuel adds a rule-based meal estimator (works offline) next to the optional AI path. */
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

  /* ---------- Exercise library: a sheet, not an inline list ---------- */
  function libCard2(){
    return '<section class="card"><h2>Exercise library<small>'+CUE_LIST.length+' lifts with form cues</small></h2><button class="btn sm" data-act="bodylib">Browse the library</button></section>';
  }
  function libSheet(){
    sheet('<h2>Exercise library</h2><p class="muted" style="font-size:13px;margin:0 0 var(--s3)">'+CUE_LIST.length+' lifts. Tap a lift for its form cues.</p><div class="list bd-lib">'+CUE_LIST.map(r=>{
      const id=slug(r[0]),c=CUES[id];
      return '<div class="li" style="display:block"><button class="bd-libbtn" data-act="bodycue" data-id="'+esc(id)+'" aria-expanded="false"><b>'+esc(r[0])+'</b><span class="muted">'+esc(r[1])+'</span></button>'+
        (c?'<div class="cue" data-cue="'+esc(id)+'" hidden><ol>'+c.c.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p><b>Avoid:</b> '+esc(c.x)+'</p></div>':'')+'</div>';
    }).join('')+'</div><div class="row" style="margin-top:var(--s3)"><button class="btn" data-act="sheetclose">Close</button></div>');
  }
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="bodylib"],[data-act="bodycue"]');if(!t)return;
    ev.preventDefault();ev.stopPropagation();
    if(t.dataset.act==='bodylib'){libSheet();return}
    const box=document.querySelector('#layer [data-cue="'+t.dataset.id+'"]');if(!box)return;
    const open=box.hidden;box.hidden=!open;t.setAttribute('aria-expanded',String(open));
  },true);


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
  function newTrain(){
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
      number:(!rest&&planned>0)?String(logged):'',unit:(!rest&&planned>0)?'of '+planned+' sets':'',sub:sub,chips:chips,
      actions:rest?[]:['<button class="btn '+(gymDone?'':'pri')+'" data-act="habit" data-key="gym">'+(gymDone?'Session marked done':'Mark session done')+'</button>']});
    /* deload card is a plain card here: the hero above is the only hero */
    const notes=Array.from(root.querySelectorAll('section.card')).filter(s=>{const h=s.querySelector('h2');return h&&/^(Deload week|Stalled for)/.test(h.textContent.trim())})
      .map(s=>html(s).replace('class="card hero"','class="card"')).join('');
    const week=html(root.querySelector('.week'));
    const restBar=html(root.querySelector('.restbar'));
    const ex=html(part(root,'section.card','Exercises'));
    let cardio=html(part(root,'section.card','Cardio log'));
    if(cardio&&plan.cardio)cardio=cardio.replace('</h2>','</h2><p style="margin:0 0 12px;font-size:14px">'+esc(plan.cardio)+'</p>');
    const at=actTotals(d);
    if(cardio&&at.n)cardio=cardio.replace('</h2>','</h2><p class="muted" style="margin:0 0 12px;font-size:13px">Plus '+at.min+' min from activities'+(at.kcal?' (about '+Math.round(at.kcal)+' kcal)':'')+'. Cardio total '+((+dd.cardioMin||0)+at.min)+' min.</p>');
    return hero+seg('train')+dateNav()+swapCard(d,plan,rest)+notes+recoveryCard(d)+'<div class="card" style="margin-top:14px">'+week+'</div>'+restBar+
      '<div class="grid w2"><div class="col">'+ex+cardio+'</div><div class="col">'+quiet(prCard())+quiet(libCard2())+'</div></div>';
  }

  /* ---------- rule-based meal estimator ---------- */
  const STOP=new Set(['with','and','of','the','a','an','in','plain','no','to','on','some','my','x']);
  const UNITS=new Set(['katori','bowl','cup','glass','plate','piece','pc','slice','scoop','serving','tbsp','tsp','spoon','portion','pack','can','roll','large','small','medium','big','full','half']);
  const NUMW={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:.5,quarter:.25,couple:2};
  const DEFAULTS={dal:'Dal tadka',rice:'Steamed rice cooked',curd:'Curd full-fat',dahi:'Curd full-fat',paneer:'Paneer full-fat',milk:'Milk toned 3%',tea:'Chai with milk and sugar',chai:'Chai with milk and sugar',coffee:'Cappuccino',dosa:'Dosa plain',sabzi:'',whey:'Whey protein scoop'};
  const sing=w=>{
    if(w.length>4&&/ies$/.test(w))return w.slice(0,-3)+'y';
    if(w.length>4&&/(ses|xes|ches|shes)$/.test(w))return w.slice(0,-2);
    if(w.length>3&&/s$/.test(w)&&!/ss$/.test(w))return w.slice(0,-1);
    return w;
  };
  const toks=(s,keepUnits)=>String(s).toLowerCase().replace(/[^a-z\s]/g,' ').split(/\s+/).filter(Boolean).map(sing).filter(w=>!STOP.has(w)&&(keepUnits||!UNITS.has(w)));
  let CAND=null;
  function cands(){
    if(CAND)return CAND;
    CAND=[];
    REF.forEach((r,i)=>{
      [[r[0],true]].concat(String(r[1]||'').split(',').map(a=>[a.trim(),false])).forEach(([nm,isName])=>{
        if(!nm)return;
        const full=new Set(toks(nm,true)),core=new Set(toks(nm,false));
        if(full.size)CAND.push({i,isName,full,core,str:nm.toLowerCase()});
      });
    });
    return CAND;
  }
  function bestRef(seg){
    const out={};
    [true,false].forEach(keep=>{
      if(out.row)return;
      const S=new Set(toks(seg,keep));if(!S.size)return;
      let best=null;
      cands().forEach(c=>{
        const C=keep?c.full:c.core;if(!C.size)return;
        let inter=0;S.forEach(w=>{if(C.has(w))inter++});
        const sAll=inter===S.size,cAll=inter===C.size;
        if(!sAll&&!cAll)return;
        const sc=inter*10-(C.size-inter)*3-(S.size-inter)*3+(sAll&&cAll?30:0)+(c.isName?1:0);
        if(!best||sc>best.sc||(sc===best.sc&&c.i<best.c.i))best={c,sc};
      });
      const key=[...S].join(' '),ov=DEFAULTS[key];
      if(ov&&(!best||best.sc<40)){const r=REF.findIndex(x=>x[0]===ov);if(r>=0)best={c:{i:r},sc:99}}
      if(best)out.row=REF[best.c.i];
    });
    return out.row||null;
  }
  function refAmount(row){const m=String(row[2]).match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);return m?+m[1]:0}
  function refIsMl(row){const m=String(row[2]).match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);return !!m&&m[2].toLowerCase()==='ml'}
  function numTok(w){
    if(/^\d+\/\d+$/.test(w)){const p=w.split('/');return +p[0]/+p[1]}
    if(/^\d+(\.\d+)?$/.test(w))return +w;
    return NUMW[w]!=null?NUMW[w]:null;
  }
  /* words after a number that name a measure; counts of things (pieces, biscuits, puris...) all become 'piece' */
  const UMAP={piece:'piece',pc:'piece',pcs:'piece',no:'piece',nos:'piece',biscuit:'piece',puri:'piece',roll:'piece',cube:'piece',can:'piece',pack:'piece',bar:'piece',
    katori:'katori',bowl:'bowl',cup:'cup',glass:'glass',plate:'plate',slice:'slice',scoop:'scoop',tbsp:'tbsp',tablespoon:'tbsp',tsp:'tsp',teaspoon:'tsp',spoon:'tsp',serving:'serving',portion:'serving'};
  const MEASURE=new Set(['katori','bowl','cup','glass','plate','slice','scoop','tbsp','tsp','g','ml','kg','l']);
  const unitOf=w=>{w=String(w||'');return UMAP[w]||UMAP[sing(w)]||null};
  /* "2 roti" / "roti x2" / "paneer 100 g" / "dal 1 katori" / "half a samosa" / "1.5 cups rice" -> {text, n, grams, unit} */
  function parseSeg(raw){
    let s=' '+String(raw).toLowerCase().replace(/[()]/g,' ').replace(/(\d)\s*[x×](?=\s|$)/g,'$1 ').replace(/(^|\s)[x×]\s*(\d)/g,'$1$2')
      .replace(/(\d+)\s*½/g,(m,a)=>(+a+.5)+' ').replace(/½/g,' 0.5 ').replace(/(\d+)\s+(\d+)\/(\d+)/g,(m,a,b,c)=>(+a+b/c)+' ')+' ',grams=null,n=null,unit=null;
    s=s.replace(/(\d+(?:\.\d+)?)\s*(kg|gms?|grams?|g|ml|millilit(?:re|er)s?|litres?|liters?|l)(?![a-z])/,(m,v,u)=>{v=+v;if(/^(kg|l|lit)/.test(u))v*=1000;grams=v;return ' '});
    const re=/(?:^|\s)(\d+\/\d+|\d+(?:\.\d+)?|half|quarter|an?|one|two|three|four|five|six|seven|eight|nine|ten|couple)(?=\s|$)/;
    let m=s.match(re);
    if(m){
      /* "a" and "an" only count as one when they open the item */
      if((m[1]==='a'||m[1]==='an')&&s.trim().indexOf(m[1]+' ')!==0)m=null;
    }
    if(m){n=numTok(m[1]);
      const tail=s.slice(m.index+m[0].length).trim().split(/\s+/)[0];
      if(grams==null)unit=unitOf(tail);
      s=s.replace(m[0],' ');
      /* "half a samosa": drop the filler article after half or quarter */
      if(n!=null&&n<1)s=s.replace(/(^|\s)(a|an|of)(?=\s)/,' ');
    }
    return {text:s.replace(/\s+/g,' ').trim(),n:n,grams:grams,unit:unit,size:/(^|\s)(large|big)(?=\s|$)/.test(s)?1.25:/(^|\s)small(?=\s|$)/.test(s)?.75:1};
  }
  /* What the serving text says: how many of each unit one serving holds, and what a bare count means */
  function servingInfo(row){
    const sv=String(row[2]),lead=sv.match(/^(\d+(?:\.\d+)?)\s*([a-z]*)/i),U={},info={units:U,count:null,word:'pieces',amt:refAmount(row),ml:refIsMl(row),medium:/^1 medium\b/i.test(sv)};
    if(lead){
      const N=+lead[1],w=lead[2].toLowerCase(),u=unitOf(w);
      if(MEASURE.has(w)||(u&&u!=='piece'&&u!=='serving')){if(u&&u!=='serving')U[u]=N}
      else{info.count=N;U.piece=N;if(u==='piece'||(w.length>3&&/s$/.test(w)&&u==null))info.word=w}
    }
    const re=/(\d+(?:\.\d+)?)\s*(pieces?|pcs|katori|bowl|cups?|glass|plate|slice|scoop|tbsp|tsp|puris?|biscuits?|rolls?)s?\b/gi;let m;
    while((m=re.exec(sv))){const u=unitOf(m[2].toLowerCase());if(u&&U[u]==null)U[u]=+m[1]}
    return info;
  }
  const UG=(u,ml)=>({katori:150,bowl:ml?250:200,cup:ml?240:160,glass:250,tbsp:15,tsp:5,scoop:30,plate:250,slice:30})[u]||0;
  const fmtN=v=>String(rnd(v,100));
  const plural=(w,n)=>n===1?w.replace(/s$/,''):(/s$/.test(w)?w:w+'s');
  /* turn what was typed into a share of the table serving: {k, qty, note} */
  function scaleFor(row,q){
    const si=servingInfo(row),sv=String(row[2]),amt=si.amt,gl=si.ml?'ml':'g',gtxt=k=>amt>0?' (about '+Math.round(k*amt)+' '+gl+')':'';
    const one={k:1,qty:sv,note:''};
    if(q.grams!=null){
      if(amt>0)return {k:q.grams/amt,qty:Math.round(q.grams)+' '+gl,note:''};
      return {k:1,qty:sv,note:'Table portion has no weight, so 1 portion is shown. Adjust the numbers.'};
    }
    if(q.n==null&&q.size!==1&&si.medium)q.n=1;   // "large apple" means one large apple
    if(q.n==null){one.note='No quantity given, so 1 portion is shown.';return one}
    const n=q.n,sizeK=si.medium?q.size:1;let k=n,r;
    if(q.unit==='piece'){
      const pc=si.count!=null?si.count:si.units.piece;
      if(pc!=null){k=n/pc*sizeK;r={k:k,qty:fmtN(n)+' '+plural(si.word,n)+gtxt(k),note:''}}
      else return {k:1,qty:sv,note:'The table portion is not counted in pieces, so 1 portion is shown. Adjust the numbers.'};
    }else if(q.unit){
      if(si.units[q.unit]!=null){k=n/si.units[q.unit];r={k:k,qty:fmtN(n)+' '+q.unit+(n===1||q.unit==='tbsp'||q.unit==='tsp'?'':'s')+gtxt(k),note:''}}
      else if(UG(q.unit,si.ml)&&amt>0){k=n*UG(q.unit,si.ml)/amt;r={k:k,qty:fmtN(n)+' '+q.unit+(n===1||q.unit==='tbsp'||q.unit==='tsp'?'':'s')+gtxt(k),note:''}}
      else{k=n;r={k:k,qty:(n===1?'':fmtN(n)+' × ')+sv,note:''}}
    }else{
      /* a bare number: pieces when the serving is "N pieces", else whole servings */
      if(si.count!=null&&si.count>1){k=n/si.count;r={k:k,qty:fmtN(n)+' '+plural(si.word,n)+gtxt(k),note:''}}
      else{k=n*sizeK;r={k:k,qty:(k===1?'':fmtN(k)+' × ')+sv,note:''}}
    }
    return r;
  }
  const tidy=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const rnd=(v,k)=>Math.round(v*k)/k;
  function estimateRule(text){
    const prot=String(text||'').replace(/\n/g,', ');
    let src=prot;
    cands().forEach(c=>{if(/ and /.test(c.str)&&src.toLowerCase().indexOf(c.str)>=0){src=src.replace(new RegExp(c.str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'ig'),c.str.replace(/ and /g,' _and_ '))}});
    const parts=src.split(/\s*(?:,|;|\+|&|\band\b)\s*/i).map(x=>x.replace(/_and_/g,'and').trim()).filter(Boolean);
    return parts.map(p=>{
      const q=parseSeg(p),row=q.text?bestRef(q.text):null;
      if(!row)return {name:tidy(p.replace(/\s+/g,' ')),qty:'',kcal:'',p:'',c:'',f:'',basis:'none',note:'Not in the food table. Fill in what you know.'};
      const sc=scaleFor(row,q),k=sc.k,qty=sc.qty,note=sc.note;
      return {name:row[0],qty:qty,kcal:Math.round(row[3]*k),p:rnd(row[4]*k,10),c:rnd(row[5]*k,10),f:rnd(row[6]*k,10),basis:'ref',note:note};
    });
  }
  window.bodyEstimate=estimateRule;   // read-only helper, handy for checks

  /* ---------- Fuel ---------- */
  const sig=v=>v===''||v==null?'':v;
  function mealCard(){
    const e=state.est,ai=!!state.sampleFn;
    let o='<section class="card"><h2>Log a meal<small>check each line, then save</small></h2>';
    o+='<form class="stack" data-form="bmest"><label class="fld"><span>What did you eat, with quantities</span><textarea id="bmtext" name="text" placeholder="2 veg puffs, 1 samosa and a chai with sugar" style="min-height:76px"'+(e.busy?' disabled':'')+'>'+esc(e.text||'')+'</textarea></label>'+(ai?photoUi():'')+
      '<div class="row wrap"><button class="btn pri" type="submit"'+(e.busy?' disabled':'')+'>Estimate</button>'+(ai?'<button class="btn" type="button" data-act="bmai"'+(e.busy?' disabled':'')+'>'+(e.busy?'Estimating…':'Estimate with AI')+'</button>':'')+(e.items?'<button class="btn ghost" type="button" data-act="estclear">Clear</button>':'')+'</div></form>';
    if(e.msg){const m=/permission|declined|granted/i.test(e.msg)?'The AI estimate is not available right now. Use Estimate, or enter numbers yourself below.':e.msg;o+='<p style="color:var(--warn);font-size:13px;margin:12px 0 0">'+esc(m)+'</p>'}
    if(e.items){
      const num=x=>+x||0,tot=e.items.reduce((a,i)=>({k:a.k+num(i.kcal),p:a.p+num(i.p),c:a.c+num(i.c),f:a.f+num(i.f)}),{k:0,p:0,c:0,f:0});
      const miss=e.items.filter(i=>i.basis==='none').length;
      o+='<div class="sep"></div><div class="row sp wrap"><span class="lbl">Estimate</span><span class="mono" style="font-size:13px">'+Math.round(tot.k)+' kcal · P '+Math.round(tot.p)+' · C '+Math.round(tot.c)+' · F '+Math.round(tot.f)+'</span></div>'+
        (e.summary?'<p class="muted" style="font-size:13px;margin:8px 0 0">'+esc(e.summary)+'</p>':'')+
        '<form data-form="bmsave" class="stack" style="margin-top:12px">'+e.items.map((i,n)=>{
          const unk=i.basis==='none';
          return '<div class="pend"><div class="row sp">'+(unk?'<input type="text" name="n'+n+'" value="'+esc(i.name)+'" aria-label="Item name" style="flex:1;min-width:0">':'<b>'+esc(i.name)+'</b><input type="hidden" name="n'+n+'" value="'+esc(i.name)+'">')+'<span class="pill'+(i.basis==='ref'?' good':unk?' warn':'')+'">'+(i.basis==='ref'?'from table':unk?'fill in':'estimated')+'</span></div>'+
            ((i.qty||i.note)?'<span class="muted" style="font-size:12px">'+esc(i.qty)+(i.qty&&i.note?' · ':'')+esc(i.note||'')+'</span>':'')+'<input type="hidden" name="q'+n+'" value="'+esc(i.qty)+'">'+
            '<div class="fgrid" style="grid-template-columns:repeat(4,1fr)"><label class="fld"><span>kcal</span><input type="number" name="k'+n+'" value="'+sig(i.kcal)+'" inputmode="numeric"></label><label class="fld"><span>P g</span><input type="number" step="0.1" name="p'+n+'" value="'+sig(i.p)+'" inputmode="decimal"></label><label class="fld"><span>C g</span><input type="number" step="0.1" name="c'+n+'" value="'+sig(i.c)+'" inputmode="decimal"></label><label class="fld"><span>F g</span><input type="number" step="0.1" name="f'+n+'" value="'+sig(i.f)+'" inputmode="decimal"></label></div></div>';
        }).join('')+
        '<div class="row"><button class="btn pri" type="submit">Save to '+esc(dlabel(state.date))+'</button><span class="muted" style="font-size:12px">Edit any number first if you know better.'+(miss?' Lines left empty are not saved.':'')+'</span></div></form>';
    }
    return o+'</section>';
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
    const stats=statRow([{label:'Calories',value:String(Math.round(tot.kcal)),sub:'of '+T.kcal+' kcal'},mac('Carbs',tot.c,T.carbs,tot.nM,tot.cK),mac('Fat',tot.f,T.fat,tot.nM,tot.fK)]);
    const mealsCard='<section class="card"><h2>Meals<small>'+meals.length+' logged</small></h2>'+(meals.length?'<div class="list">'+meals.map(mealRow).join('')+'</div>':emptyState('Nothing logged for '+dlabel(d)+' yet. Describe a meal above and tap Estimate.'))+'</section>';
    const water='<section class="card"><h2>Water<small>'+(tot.water/1000).toFixed(2)+' of '+(T.waterMl/1000)+' L</small></h2>'+slideTile({icon:IC2.water,label:'Today',key:'water',val:Math.max(0,tot.water),min:0,max:5000,step:50,fmt:v=>v.toLocaleString('en-IN')+' ml',target:T.waterMl,targetTxt:(T.waterMl/1000)+' L goal',btns:[-50,50,250]})+'</section>';
    const prog=!!(window.PROGRAM&&PROGRAM.on(d));
    const warn=prog?PROGRAM.fuelWarn(d):'',planMeals=prog?PROGRAM.mealsCard(d):'';
    const quick='<section class="card"><h2>Quick add<small>reference portions</small></h2>'+foodChips()+'</section>';
    const manual='<section class="card quiet"><details><summary style="cursor:pointer;font-weight:600">Enter numbers yourself</summary><form class="stack" data-form="meal" style="margin-top:12px"><label class="fld"><span>Name</span><input type="text" name="name" placeholder="Paneer bhurji" required></label><div class="fgrid"><label class="fld"><span>kcal</span><input type="number" name="kcal" inputmode="numeric" required></label><label class="fld"><span>Protein g</span><input type="number" name="p" inputmode="decimal"></label><label class="fld"><span>Carbs g</span><input type="number" name="c" inputmode="decimal"></label><label class="fld"><span>Fat g</span><input type="number" name="f" inputmode="decimal"></label></div><div><button class="btn pri" type="submit">Add meal</button></div></form></details></section>';
    return hero+seg('fuel')+dateNav()+warn+stats+'<div class="grid w2"><div class="col">'+mealCard()+mealsCard+'</div><div class="col">'+water+planMeals+quiet(tplCard())+quick+manual+'</div></div>';
  }

  /* ---------- events (own data-form / data-act names; the base handlers ignore them) ---------- */
  document.addEventListener('submit',ev=>{
    const f=ev.target.closest&&ev.target.closest('[data-form="bmest"],[data-form="bmsave"]');if(!f)return;
    ev.preventDefault();
    const fd=new FormData(f),d=state.date;
    if(f.dataset.form==='bmest'){
      const text=String(fd.get('text')||'').trim();
      state.est={busy:false,items:null,text:text,msg:'',summary:''};
      if(!text){state.est.msg='Type what you ate first.';render();return}
      const items=estimateRule(text);
      state.est.items=items;
      const hit=items.filter(i=>i.basis==='ref').length;
      state.est.summary=hit?hit+' of '+items.length+' matched the food table.':'Nothing matched the food table, so fill the numbers in yourself.';
      render();return;
    }
    const its=state.est.items||[];let saved=0;
    its.forEach((it,n)=>{
      const raw=k=>String(fd.get(k+n)||'').trim();
      if(!raw('k')&&!raw('p')&&!raw('c')&&!raw('f'))return;
      const e={type:'meal',name:raw('n')||it.name,portion:raw('q'),kcal:+raw('k')||0,p:+raw('p')||0,date:d};
      if(it.basis!=='none'||raw('c'))e.c=+raw('c')||0;
      if(it.basis!=='none'||raw('f'))e.f=+raw('f')||0;
      addEntry(e);saved++;
    });
    if(!saved){state.est.msg='Fill in at least one number before saving.';render();return}
    clearPhotos();state.est={busy:false,items:null,text:'',msg:'',summary:''};toast(saved===1?'Meal saved':saved+' items saved');render();
  },true);
  document.addEventListener('click',ev=>{
    const t=ev.target.closest&&ev.target.closest('[data-act="bmai"]');if(!t)return;
    ev.preventDefault();ev.stopPropagation();
    const ta=document.getElementById('bmtext');estimateMeal(ta?ta.value:String(state.est.text||''));
  },true);
  document.addEventListener('input',ev=>{const t=ev.target;if(t&&t.id==='bmtext')state.est.text=t.value});

  /* the remove-set cross on a logged set gets a 44 px hit area without growing the chip */
  try{const st=document.createElement('style');st.textContent='.setchip{align-items:center}.setchip button[data-act="setdel"]{min-width:44px;min-height:44px;margin:-14px -10px -14px 0}.exrow,.ex{min-width:0}.bd-libbtn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:44px;padding:var(--s2) 0;background:none;border:0;color:var(--fg);font:inherit;text-align:left;cursor:pointer}.bd-libbtn .muted{font-size:12px}.bd-lib .cue{margin:0 0 var(--s2)}';document.head.appendChild(st)}catch(e){}

  /* ---------- install ---------- */
  vTrain=function(){return newTrain()};
  vFuel=function(){return newFuel()};
  if(oldWrap)xWrap=function(v,html){
    if((v==='train'||v==='fuel')&&String(html).indexOf('data-body-seg')>=0){state.bodyView=v;return html}
    return oldWrap(v,html);
  };
})();
