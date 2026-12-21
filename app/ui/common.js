/* Shared UI components. Plain functions returning HTML strings; nothing runs on load except the R4 polish hooks at the end. See DESIGN.md. */
(function(){
  function ui_esc(s){
    if(typeof window.esc==='function')return window.esc(s);
    return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});
  }
  /* a string that starts with "<" is treated as ready HTML, anything else is escaped text */
  function ui_html(x){return typeof x==='string'&&x.charAt(0)==='<'?x:null}
  function ui_list(x){return x==null||x===''?[]:Array.isArray(x)?x:[x]}

  /* r2 line icons (24 viewBox, 1.6 stroke, currentColor). Replace the default habit, mood and sleep emoji. */
  var R2={
    wake:'<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M5 4.5L3 6.5M19 4.5l2 2"/>',
    mobility:'<circle cx="12" cy="5" r="2"/><path d="M12 7.5v5.5M6 10l6 1.5 6-1.5M12 13l-3.5 7M12 13l3.5 7"/>',
    creatine:'<rect x="3.5" y="9" width="17" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.2 8.4l6.4 7.2" />',
    gym:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    cfa:'<path d="M5 4h4v16H5zM9 6h4v14H9zM14.2 6.8l3.8-1 3 13.6-3.8 1z"/>',
    study:'<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13C17 4 14 4.5 12 6zM12 6v13"/>',
    water:'<path d="M12 3.5c3.5 4 6 7 6 10.2a6 6 0 0 1-12 0C6 10.5 8.5 7.5 12 3.5z"/>',
    protein:'<path d="M6.5 4h11l-1.2 15.2a1.5 1.5 0 0 1-1.5 1.3H9.2a1.5 1.5 0 0 1-1.5-1.3zM7 9.5h10"/>',
    alcohol:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    clean:'<path d="M12 3.5l7 2.5v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    bed:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    mood1:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M8.5 16.5c1-1.8 2.2-2.5 3.5-2.5s2.5.7 3.5 2.5"/>',
    mood2:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M9 15.5c1-.8 2-1.2 3-1.2s2 .4 3 1.2"/>',
    mood3:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M9 15h6"/>',
    mood4:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M9 14c1 .9 2 1.3 3 1.3s2-.4 3-1.3"/>',
    mood5:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M8 13.5c.5 2.5 2 3.8 4 3.8s3.5-1.3 4-3.8z"/>',
    sleep1:'<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2M6 11v2"/>',
    sleep2:'<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2M6 11v2M9 11v2"/>',
    sleep3:'<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2M6 11v2M9 11v2M12 11v2"/>',
    sleep4:'<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2M6 11v2M9 11v2M12 11v2M15 11v2"/>',
    sleep5:'<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2M6 11v2M9 11v2M12 11v2M15 11v2M18 11v2"/>'
  };
  window.r2Icon=function(name){
    if(!R2[name])return '';
    try{
      if(!document.getElementById('r2-icons')){
        var st=document.createElement('style');st.id='r2-icons';
        st.textContent='.r2i{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.2em;flex:none}'+
          '.rate button .r2i{width:26px;height:26px;vertical-align:middle;color:var(--mute)}.rate button[aria-pressed=true] .r2i{color:var(--accent)}'+
          '.hi .r2i{color:var(--accent)}';
        document.head.appendChild(st);
      }
    }catch(e){}
    return '<svg class="r2i" viewBox="0 0 24 24" aria-hidden="true">'+R2[name]+'</svg>';
  };
  var SCENES=['coast','gym','table','arch','study','ridge'];

  /* chips: array of HTML strings, text strings, or {text, tone:'acc'|'good'|'warn'|'bad'} */
  function ui_chip(c){
    if(c&&typeof c==='object')return '<span class="pill'+(c.tone?' '+ui_esc(c.tone):'')+'">'+ui_esc(c.text)+'</span>';
    return ui_html(c)||'<span class="pill">'+ui_esc(c)+'</span>';
  }

  window.secHero=function(o){
    o=o||{};
    var scene=SCENES.indexOf(o.scene)>=0?o.scene:'coast';
    var chips=ui_list(o.chips).map(ui_chip).join('');
    var acts=ui_list(o.actions).map(function(a){return ui_html(a)||ui_esc(a)}).join('');
    var num=(o.number!=null&&o.number!=='')?'<div class="sec-hero__num mono">'+ui_esc(o.number)+(o.unit?'<small>'+ui_esc(o.unit)+'</small>':'')+'</div>':'';
    return '<section class="sec-hero" data-scene="'+scene+'"><div class="sec-hero__shade" aria-hidden="true"></div><div class="sec-hero__in">'+
      (o.eyebrow?'<div class="sec-hero__eyebrow">'+ui_esc(o.eyebrow)+'</div>':'')+
      (o.title?'<h2 class="sec-hero__title">'+ui_esc(o.title)+'</h2>':'')+num+
      (o.sub?'<p class="sec-hero__sub">'+ui_esc(o.sub)+'</p>':'')+
      (chips?'<div class="sec-hero__chips">'+chips+'</div>':'')+
      (acts?'<div class="sec-hero__act">'+acts+'</div>':'')+
      '</div></section>';
  };

  /* items: [{key,label}] or [[key,label]]; buttons carry data-act="<act>" data-v="<key>" */
  window.subNav=function(items,current,act){
    return '<nav class="subnav" role="tablist">'+ui_list(items).map(function(it){
      var k=Array.isArray(it)?it[0]:it.key,l=Array.isArray(it)?it[1]:it.label,on=k===current;
      return '<button type="button" role="tab" data-act="'+ui_esc(act)+'" data-v="'+ui_esc(k)+'" aria-selected="'+on+'">'+ui_esc(l)+'</button>';
    }).join('')+'</nav>';
  };

  /* rows: [{label, value, sub, tone}] tone: acc|good|warn|bad */
  window.statRow=function(rows){
    var rr=ui_list(rows);
    return '<div class="statrow'+(rr.length===3?' n3':'')+'">'+rr.map(function(r){
      return '<div class="stat-t'+(r.tone?' '+ui_esc(r.tone):'')+'"><span class="lbl">'+ui_esc(r.label)+'</span><span class="stat-t__v mono">'+ui_esc(r.value)+'</span>'+(r.sub?'<span class="stat-t__s">'+ui_esc(r.sub)+'</span>':'')+'</div>';
    }).join('')+'</div>';
  };

  /* actionHtml is ready HTML (for example a .btn), not escaped */
  window.emptyState=function(text,actionHtml){
    return '<div class="emptys"><p>'+ui_esc(text)+'</p>'+(actionHtml||'')+'</div>';
  };

  /* ===================== R4 polish: motion and edge masks =====================
     render() rebuilds #app, so every effect remembers the last value per stable key and animates only what changed.
     All motion is 250 ms or less, transform/opacity/filter only, and off under prefers-reduced-motion. */
  var RM=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var dayKey=function(){try{return (state.view||'')+'@'+(state.date||'')}catch(e){return ''}};

  /* 5. masked edges: toggle .r4-mask only while a row overflows horizontally */
  var MASK_SEL='.subnav,.week,.th-tb,.bn-week,[data-scrollx]';
  function maskOne(el){
    var over=el.scrollWidth>el.clientWidth+2;
    el.classList.toggle('r4-mask',over);
    if(over){
      el.style.setProperty('--r4-l',el.scrollLeft>2?'20px':'0px');
      el.style.setProperty('--r4-r',el.scrollLeft+el.clientWidth<el.scrollWidth-2?'20px':'0px');
    }else{el.style.removeProperty('--r4-l');el.style.removeProperty('--r4-r')}
  }
  function maskAll(){
    var all=document.querySelectorAll(MASK_SEL);
    for(var i=0;i<all.length;i++){
      var el=all[i];maskOne(el);
      if(!el.__r4s){el.__r4s=1;el.addEventListener('scroll',function(){maskOne(this)},{passive:true})}
    }
  }
  window.addEventListener('resize',function(){try{maskAll()}catch(e){}});

  /* 7. odometer: digits that changed roll vertically. textContent stays the real value. */
  var ODO='[data-td="water-n"],[data-td="prot-n"],[data-td="prot-pct"],[data-td="safe"],[data-td="close-n"],[data-td="close-pct"],[data-td="kcal-n"]';
  var odoPrev={},odoRecent={};
  function firstDigitText(el){
    var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),n;
    while((n=w.nextNode())){if(/\d/.test(n.nodeValue))return n}
    return null;
  }
  /* Digits are paired token by token and right-aligned (the shorter side is padded with empty slots).
     Only digits go in rolling columns; every other character stays plain inline text, and punctuation that sits
     between brand-new digits fades in so nothing stray shows at the start. */
  function rollNode(tn,old,el0){
    var t=tn.nodeValue,num=function(x){return parseFloat(String(x).replace(/[^\d.]/g,''))||0};
    var dn=num(t)<num(old),RX=/\d[\d.,]*/g,nt=t.match(RX)||[],ot=old.match(RX)||[],i,slots=[];
    var pair=nt.length===ot.length;
    var m,re=/\d[\d.,]*/g,ti=0;
    for(i=0;i<t.length;i++)slots[i]=null;
    while((m=re.exec(t))){
      var tok=m[0],otk=pair?ot[ti].replace(/[^\d]/g,''):'',nd=tok.replace(/[^\d]/g,'').length,di=0;
      for(var j=0;j<tok.length;j++){
        if(/\d/.test(tok.charAt(j))){var oi=otk.length-(nd-di);slots[m.index+j]=oi>=0?otk.charAt(oi):'';di++}
      }
      ti++;
    }
    var frag=document.createDocumentFragment(),buf='';
    var flush=function(){if(buf){frag.appendChild(document.createTextNode(buf));buf=''}};
    var prevD=function(k){for(k--;k>=0;k--)if(slots[k]!==null)return slots[k];return undefined};
    var nextD=function(k){for(k++;k<t.length;k++)if(slots[k]!==null)return slots[k];return undefined};
    for(i=0;i<t.length;i++){
      var c=t.charAt(i),o=slots[i];
      if(o!==null&&o!==c){
        flush();
        var col=document.createElement('span');col.className='r4-col r4-roll'+(dn?' r4-dn':'');
        col.setAttribute('data-old',o);if(el0)col.style.setProperty('--r4-el','-'+el0+'ms');
        var inner=document.createElement('span');inner.textContent=c;col.appendChild(inner);frag.appendChild(col);
      }else if(o===null&&/[.,]/.test(c)&&prevD(i)===''&&nextD(i)===''){
        flush();var f=document.createElement('span');f.className='r4-in';f.textContent=c;if(el0)f.style.setProperty('--r4-el','-'+el0+'ms');frag.appendChild(f);
      }else buf+=c;
    }
    flush();
    tn.parentNode.replaceChild(frag,tn);
  }
  /* when the roll ends the columns go back to plain text, so the settled number is exactly the unanimated one */
  function unwrapLater(el,ms){
    setTimeout(function(){
      if(window.__r4keep)return;/* test hook: keep columns for frame-by-frame captures */
      var c=el.querySelectorAll('.r4-col,.r4-in');
      for(var i=0;i<c.length;i++){c[i].parentNode.replaceChild(document.createTextNode(c[i].textContent),c[i])}
      el.normalize();
    },ms);
  }
  function odometer(){
    var els=document.querySelectorAll(ODO),seen={};
    for(var i=0;i<els.length;i++){
      var el=els[i],tn=firstDigitText(el);if(!tn)continue;
      var base=dayKey()+'#'+el.getAttribute('data-td'),key=base,k=0;
      while(seen[key]){k++;key=base+k}seen[key]=1;
      var txt=tn.nodeValue,old=odoPrev[key];odoPrev[key]=txt;
      if(old===undefined)continue;
      if(old!==txt){odoRecent[key]={t:Date.now(),old:old};if(!RM.matches){rollNode(tn,old);unwrapLater(el,270)}}
      else if(odoRecent[key]&&Date.now()-odoRecent[key].t<240&&!RM.matches){var ee=Date.now()-odoRecent[key].t;rollNode(tn,odoRecent[key].old,ee);unwrapLater(el,270-ee)}
    }
  }

  /* 8 + 9. checkmark draw and icon swap on the habit that just flipped to done */
  var tickPrev={},tickRecent={};
  function ticks(){
    var dk=dayKey(),nodes=document.querySelectorAll('.hcell,.bn-row2');
    for(var i=0;i<nodes.length;i++){
      var row=nodes[i],h=row.querySelector('.habit,.habit-wrap,.bn-item');if(!h)continue;
      var kEl=h.getAttribute('data-key')?h:row.querySelector('[data-key]');if(!kEl)continue;
      var key=dk+'#'+kEl.getAttribute('data-key')+(h.classList.contains('bn-item')?'b':'h');
      var done=h.classList.contains('done'),was=tickPrev[key];tickPrev[key]=done;
      var tk=h.querySelector('.ck,.bn-tick');if(!tk)continue;
      if(done&&was===false)tickRecent[key]=Date.now();
      var el=Date.now()-(tickRecent[key]||0);
      if(done&&tickRecent[key]&&el<230&&!RM.matches){
        tk.style.setProperty('--r4-el','-'+el+'ms');tk.classList.add('r4-draw','r4-swap');
        (function(t){setTimeout(function(){t.classList.remove('r4-draw','r4-swap');t.style.removeProperty('--r4-el')},260-el)})(tk);
      }
    }
  }

  /* 9. blurred icon swap when an icon inside the same button changes (mic/stop, Saved state) */
  function swapIt(el){
    if(RM.matches||!el||el.__r4sw)return;el.__r4sw=1;
    el.classList.add('r4-swap');setTimeout(function(){el.classList.remove('r4-swap');el.__r4sw=0},220);
  }
  try{
    new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++){
        var m=ms[i],t=m.target;
        if(m.type==='attributes'){if(t.matches&&t.matches('.th-ib,#vmic,[data-x="vlisten"]'))swapIt(t);continue}
        var el=t.nodeType===3?t.parentNode:t;
        if(!el||!el.closest)continue;
        var b=el.closest('button,[data-th="st"]');
        if(b&&b===el&&!b.closest('#toast'))swapIt(b);
      }
    }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-pressed']});
  }catch(e){}

  /* wrap render once: run the effects after the real render */
  function after(){
    try{maskAll()}catch(e){}
    try{odometer()}catch(e){}
    try{ticks()}catch(e){}
  }
  if(typeof window.render==='function'&&!window.render.__r4){
    var r0=window.render;
    window.render=function(){var r=r0.apply(this,arguments);after();return r};
    window.render.__r4=1;
  }
  try{after()}catch(e){}

  /* 10. delete collapse: the row fades and collapses (200 ms) before the real handler runs */
  var DEL=['tododel','entdel','ptdel','rvdel','acaddel','sgdel'].map(function(a){return '[data-act="'+a+'"]'}).concat(['[data-th="del"]']);
  document.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest(DEL.join(','));if(!b)return;
    if(b.__r4go){b.__r4go=false;return}
    if(RM.matches||b.dataset.insheet)return;
    var id=(b.dataset.id||'').replace(/"/g,'');
    var row=b.getAttribute('data-th')==='del'?document.querySelector('.th-row[data-id="'+id+'"]'):(b.closest('.li,.mx,.th-row,li,tr')||b.parentElement);
    if(!row||row.classList.contains('r4-out')||row.matches('.card,section,#app,.sheet'))return;
    ev.stopImmediatePropagation();ev.preventDefault();
    row.style.setProperty('--r4-h',row.offsetHeight+'px');row.classList.add('r4-out');
    setTimeout(function(){
      var tgt=b;
      if(!b.isConnected){
        var sel=DEL.filter(function(s){return b.matches(s)})[0];
        tgt=sel&&document.querySelector(sel+'[data-id="'+id+'"]');
      }
      if(!tgt)return;tgt.__r4go=true;tgt.click();
    },200);
  },true);

  /* a deleted to-do had no way back: restore it from a snapshot via the Undo toast (hard rule 6) */
  if(typeof window.delTodo==='function'&&!window.delTodo.__r4){
    var dt0=window.delTodo;
    window.delTodo=function(id){
      var snap=null;try{snap=JSON.parse(JSON.stringify((state.todos||[]).find(function(t){return t.id===id})||null))}catch(e){}
      var r=dt0.apply(this,arguments);
      if(snap)toast('To-do deleted',{undo:function(){
        if(!state.todos.some(function(t){return t.id===snap.id})){state.todos.push(snap);try{wSet('todos',snap.id)}catch(e){}scheduleRender()}
      }});
      return r;
    };
    window.delTodo.__r4=1;
  }

  /* 10. toast stack: newest on top, older ones scaled and offset behind it, at most 3 visible */
  var stack=[],curExp=0;
  function stackPaint(){stack.forEach(function(s,i){s.el.style.setProperty('--n',String(stack.length-i))})}
  function stackDrop(s){
    var i=stack.indexOf(s);if(i<0)return;stack.splice(i,1);
    s.el.classList.add('r4-gone');setTimeout(function(){if(s.el.parentNode)s.el.parentNode.removeChild(s.el)},200);stackPaint();
  }
  function stackPush(html,fn,exp){
    var el=document.createElement('div');el.className='toast r4-old';el.innerHTML=html;
    var s={el:el,fn:fn};
    el.addEventListener('click',function(ev){
      var u=ev.target.closest&&ev.target.closest('[data-act="toastundo"],[data-act="undo"]');if(!u)return;
      ev.stopPropagation();ev.preventDefault();var f=s.fn;stackDrop(s);if(f)f();
    },true);
    document.body.appendChild(el);stack.push(s);
    while(stack.length>2)stackDrop(stack[0]);
    stackPaint();
    setTimeout(function(){stackDrop(s)},Math.max(300,exp-Date.now()));
  }
  function restoreItems(items){
    return function(){
      items.forEach(function(x){if(!state.entries.some(function(z){return z.id===x.id})){state.entries.push(x);wSet('entries',x.id)}});
      items.forEach(function(x){if(x.src)fixParent(x.src)});
      scheduleRender();toast('Restored');
    };
  }
  function wrapToast(name){
    var f0=window[name];if(typeof f0!=='function'||f0.__r4)return;
    var w=function(){
      var el=document.getElementById('toast'),snap=null;
      if(el&&!el.hidden&&el.innerHTML.trim()&&curExp>Date.now()+250){
        snap={html:el.innerHTML,fn:state.toastUndo||null,un:state.undo||null,exp:curExp};
      }
      var r=f0.apply(this,arguments);
      curExp=Date.now()+(name==='undoToast'?6000:(state.toastUndo?5000:2200));
      if(snap){
        var fn=snap.fn||(snap.un&&!snap.fn?restoreItems(snap.un):null);
        stackPush(snap.html,fn,snap.exp);
      }
      return r;
    };
    w.__r4=1;window[name]=w;
  }
  wrapToast('toast');wrapToast('undoToast');
})();
