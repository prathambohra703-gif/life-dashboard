/* My village: a calm island where each background agent is a small character.
   Reads meta agent-* records (the same records the Status sheet and the health dot read). Read-only. Exposes window.VILLAGE. */
(function(){
  'use strict';
  var NAMES={fitbit:'Fitbit',lawfeed:'Law feed',outlook:'Outlook',paper:'Morning paper',cfa:'CFA coach',night:'Night shift',health:'Health check',sunday:'Sunday review',monthend:'Month end',journal:'Journals',scribe:'Scribe'};
  /* hours of silence before a character is "quiet"; weekly and monthly agents get longer */
  var QUIET={cfa:240,sunday:192,monthend:840,scribe:36};
  var QUIET_DEFAULT=48,MAX_SHOWN=12;
  var COATS=['#6f8f7a','#7d8fb0','#b08a6a','#9a7fa8','#6a9aa0','#b58f8f','#8f9a62','#a8956a'];
  var SKINS=['#f0d2b4','#d9a77f','#b87d56','#8d5a3b'];
  var COLS=[16,39,62,85],ROWS=[44,63,82];
  var open=false;

  function esc2(s){return typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function pretty(k){return String(k).split(/[-_.]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join(' ')||'Agent'}
  function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h}
  function ago(at,now){
    var m=Math.floor((now-at)/6e4);if(m<1)return 'just now';if(m<60)return m+' min ago';
    var h=Math.floor(m/60);if(h<48)return h+' h ago';return Math.floor(h/24)+' days ago';
  }

  /* one row per agent that really has a record, known agents first in a steady order, then the rest A to Z */
  function agents(now){
    now=now||Date.now();var out=[],order=Object.keys(NAMES);
    try{LD.list('meta').forEach(function(r){
      var m=/^agent-(.+)$/.exec((r&&r.id)||'');if(!m)return;
      var key=m[1],at=+r.at||0,lim=(QUIET[key]||QUIET_DEFAULT)*36e5,st;
      if(key==='scribe'&&typeof todayStr==='function'&&todayStr()<'2027-02-01')st='rest';
      else if(r.ok===false)st='bad';
      else if(!at||now-at>lim)st='quiet';
      else st='ok';
      out.push({key:key,name:NAMES[key]||pretty(key),at:at,st:st,summary:String(r.summary||'').trim(),detail:String(r.detail||'').trim(),
        items:Array.isArray(r.items)?r.items.filter(function(x){return x&&(x.title||x.why)}):[]});
    })}catch(e){}
    try{
      var nr=null;LD.list('meta').forEach(function(r){if(r&&/^night-\d{4}-\d\d-\d\d$/.test(r.id)&&(!nr||r.id>nr.id))nr=r});
      /* a record stuck on running for over 16 hours is treated as stale, not as live work */
      if(nr&&(nr.status==='planning'||nr.status==='running')&&!(+nr.at&&now-(+nr.at)>16*36e5)){
        var n=out.filter(function(a){return a.key==='night'})[0];
        if(n)n.working=true;
        else out.push({key:'night',name:NAMES.night,at:+nr.at||0,st:'ok',summary:'Working right now',detail:'',items:[],working:true});
      }
    }catch(e){}
    out.sort(function(a,b){var i=order.indexOf(a.key),j=order.indexOf(b.key);if(i<0)i=99;if(j<0)j=99;return i-j||a.name.localeCompare(b.name)});
    return out;
  }
  var LABEL={ok:'Worked',bad:'Had a problem',quiet:'Quiet for a long time',rest:'Resting'};
  function label(a){return a.working?'Working right now':LABEL[a.st]}
  function since(at){return at?new Date(at).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'a while ago'}
  /* the plain-English fix lives in extra.js (HEALTH.agentFix) so the health dot and the village never drift apart */
  function fixFor(a){
    try{if(window.HEALTH&&HEALTH.agentFix)return HEALTH.agentFix({key:a.key,name:a.name,st:a.st,summary:a.summary,detail:a.detail,ago:since(a.at)})}catch(e){}
    return a.st==='bad'?'Ask Claude to look at the '+a.name+' agent.':a.st==='quiet'?'Ask Claude to check its schedule.':'';
  }
  function names(l){return l.length<2?l[0]:l.slice(0,-1).join(', ')+' and '+l[l.length-1]}
  function needLook(list){return list.filter(function(a){return a.st==='bad'||a.st==='quiet'}).length}

  /* ---- styles ---- */
  function css(){
    if(document.getElementById('vl-css'))return;
    var st=document.createElement('style');st.id='vl-css';
    st.textContent=
    '/* village */'+
    '.sheet .card.vl-card{max-width:640px}'+
    '.vl-card .vl-sum{margin:0 0 var(--s3);font-size:15px}'+
    '.vl-tcard .vl-sum{margin:0 0 var(--s2);font-size:15px}'+
    '.vl{position:relative;width:100%;aspect-ratio:360/470;border-radius:var(--r1);overflow:hidden;background:var(--vl-sky1,#bcd8e6);isolation:isolate;container-type:inline-size;border:1px solid var(--hair)}'+
    '.vl[data-tone=day]{--vl-sky1:#a9d3e6;--vl-sky2:#e6f1ea;--vl-sea1:#6eb3c3;--vl-sea2:#3f8da6;--vl-dim:0}'+
    '.vl[data-tone=dusk]{--vl-sky1:#7f87b8;--vl-sky2:#f0c2a2;--vl-sea1:#5d84a6;--vl-sea2:#35607f;--vl-dim:.16}'+
    '.vl[data-tone=night]{--vl-sky1:#1a2542;--vl-sky2:#3a4a78;--vl-sea1:#2a4a6c;--vl-sea2:#17304d;--vl-dim:.34}'+
    ':root:not([data-theme=light]) .vl[data-tone=day]{--vl-dim:.12}'+
    '.vl>svg.vl-art{position:absolute;inset:0;width:100%;height:100%;display:block}'+
    '.vl-dim{fill:#0a1230;opacity:var(--vl-dim,0);pointer-events:none}'+
    '.vl-sun{display:none}.vl[data-tone=day] .vl-sun,.vl[data-tone=dusk] .vl-sun{display:block}.vl[data-tone=night] .vl-moon,.vl[data-tone=night] .vl-star{display:block}.vl-moon,.vl-star{display:none}'+
    '.vl-cloud{animation:vl-drift 70s linear infinite}.vl-cloud.b{animation-duration:105s;animation-delay:-40s}.vl-cloud.c{animation-duration:90s;animation-delay:-70s}'+
    '.vl-wave{animation:vl-wave 9s ease-in-out infinite alternate}.vl-wave.b{animation-duration:12s;animation-delay:-4s}.vl-wave.c{animation-duration:15s;animation-delay:-8s}'+
    '.vl-tree{transform-box:fill-box;transform-origin:50% 100%;animation:vl-sway 5s ease-in-out infinite alternate}.vl-tree.b{animation-duration:6.5s;animation-delay:-2s}.vl-tree.c{animation-duration:5.8s;animation-delay:-3.5s}'+
    '.vl-boat{animation:vl-boat 40s ease-in-out infinite alternate}'+
    '.vl-smoke{animation:vl-smoke 5s ease-in-out infinite}'+
    '@keyframes vl-drift{from{transform:translateX(-120px)}to{transform:translateX(480px)}}'+
    '@keyframes vl-wave{from{transform:translateX(-22px)}to{transform:translateX(22px)}}'+
    '@keyframes vl-sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}'+
    '@keyframes vl-boat{from{transform:translate(0,0)}to{transform:translate(70px,3px)}}'+
    '@keyframes vl-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}'+
    '@keyframes vl-smoke{0%{transform:translateY(0);opacity:0}25%{opacity:.8}100%{transform:translateY(-10px);opacity:0}}'+
    '@keyframes vl-twinkle{0%,100%{opacity:.55}50%{opacity:1}}'+
    '.vl-ch{position:absolute;transform:translate(-50%,-50%);width:clamp(76px,15cqw,112px);min-height:68px;padding:0;margin:0;border:0;background:transparent;color:var(--fg);display:flex;flex-direction:column;align-items:center;gap:1px;cursor:pointer;font:inherit;z-index:2;-webkit-tap-highlight-color:transparent}'+
    '.vl-ch:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:12px}'+
    '.vl-fig{width:clamp(38px,9.5cqw,62px);height:auto;aspect-ratio:40/46;display:block;overflow:visible}'+
    '.vl-body{transform-box:fill-box;transform-origin:50% 100%;animation:vl-bob 3.4s ease-in-out infinite}'+
    '.vl-walk{display:block;animation:vl-walk var(--t,18s) ease-in-out var(--dl,0s) infinite}'+
    '.vl-leg{transform-box:fill-box;transform-origin:50% 0;animation:vl-step 1.1s ease-in-out infinite alternate}.vl-leg.b{animation-direction:alternate-reverse}'+
    '.vl-z{opacity:.85;animation:vl-z 4.2s ease-out infinite}.vl-z.b{animation-delay:-2.1s}'+
    '.vl-flag{transform-box:fill-box;transform-origin:0 50%;animation:vl-flag 3.4s ease-in-out infinite}'+
    '.vl-halo{animation:vl-halo 3.4s ease-in-out infinite}'+
    '.vl-flick{animation:vl-flick 3.1s ease-in-out infinite}'+
    '@keyframes vl-walk{0%{transform:translateX(calc(var(--d,3cqw)*-1)) scaleX(1)}49%{transform:translateX(var(--d,3cqw)) scaleX(1)}50%{transform:translateX(var(--d,3cqw)) scaleX(-1)}99%{transform:translateX(calc(var(--d,3cqw)*-1)) scaleX(-1)}100%{transform:translateX(calc(var(--d,3cqw)*-1)) scaleX(1)}}'+
    '@keyframes vl-step{from{transform:translateY(-.9px)}to{transform:translateY(.4px)}}'+
    '@keyframes vl-z{0%{transform:translate(0,4px);opacity:0}20%{opacity:.85}100%{transform:translate(4px,-9px);opacity:0}}'+
    '@keyframes vl-flag{0%,100%{opacity:.78;transform:scaleX(1)}50%{opacity:1;transform:scaleX(1.07)}}'+
    '@keyframes vl-halo{0%,100%{opacity:.08}50%{opacity:.26}}'+
    '@keyframes vl-flick{0%,100%{opacity:.8}18%{opacity:.95}37%{opacity:.72}61%{opacity:1}82%{opacity:.84}}'+
    '.vl-sp{animation:vl-twinkle 2.8s ease-in-out infinite}'+
    '.vl-nm{display:block;max-width:100%;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--surface2) 90%,transparent);color:var(--fg);font-size:clamp(11px,2.1cqw,13px);line-height:1.25;text-align:center;overflow-wrap:anywhere}'+
    '.vl-ch.bad .vl-nm{box-shadow:inset 0 0 0 1px var(--bad)}'+
    '.vl-list{margin-top:var(--s3)}'+
    '.vl-row{display:flex;align-items:center;gap:var(--s2);width:100%;min-height:44px;padding:var(--s2) 0;border:0;border-top:1px solid var(--hair);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}'+
    '.vl-row .m{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.vl-row b{font-weight:600;font-size:15px}'+
    '.vl-row .s{font-size:13px;color:var(--mute);overflow-wrap:anywhere}.vl-row .w{font-size:12px;color:var(--faint)}'+
    '.vl-pill{flex:none;font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid var(--hair2);color:var(--mute);white-space:nowrap}'+
    '.vl-pill.ok{color:var(--good)}.vl-pill.bad{color:var(--bad)}.vl-pill.quiet{color:var(--warn)}'+
    '.vl-det{margin:0 0 var(--s3);font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}'+
    '.vl-work{margin:0 0 var(--s3);font-size:14px;color:var(--good)}'+
    '.vl-fix{margin:0 0 var(--s3);padding:var(--s2) var(--s3);border-radius:var(--r1);background:color-mix(in srgb,var(--bad) 10%,transparent);font-size:14px;line-height:1.5}'+
    '.vl-items{margin:0 0 var(--s3);padding-left:20px;font-size:14px}.vl-items li{margin-bottom:var(--s1)}'+
    '@media (prefers-reduced-motion:reduce){.vl *,.vl-ch *{animation:none!important}.vl-walk{transform:none!important}}';
    document.head.appendChild(st);
  }

  /* ---- art: all original, drawn here ---- */
  function tone(){var h=new Date().getHours()+new Date().getMinutes()/60;return h>=6&&h<17?'day':h>=17&&h<19.5?'dusk':'night'}
  function tree(x,y,s,c,cls){
    return '<g class="vl-tree '+cls+'" transform="translate('+x+' '+y+') scale('+s+')"><rect x="-2" y="-22" width="4" height="22" rx="2" fill="#7a5a3c"/>'+
      '<circle cx="0" cy="-30" r="13" fill="'+c+'"/><circle cx="-8" cy="-23" r="8" fill="'+c+'"/><circle cx="8" cy="-23" r="8" fill="'+c+'"/><circle cx="-3" cy="-34" r="6" fill="#fff" opacity=".12"/></g>';
  }
  function palm(x,y,s,cls){
    return '<g class="vl-tree '+cls+'" transform="translate('+x+' '+y+') scale('+s+')"><path d="M0 0 Q3 -18 -1 -34" stroke="#8a6a46" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+
      '<path d="M-1 -34 Q-14 -40 -22 -30 Q-10 -36 -1 -34Z M-1 -34 Q12 -42 22 -32 Q10 -37 -1 -34Z M-1 -34 Q-6 -48 -16 -48 Q-8 -42 -1 -34Z M-1 -34 Q6 -48 16 -47 Q8 -41 -1 -34Z" fill="#4f8a5c"/></g>';
  }
  function house(x,y,wall,roof){
    return '<g transform="translate('+x+' '+y+')"><rect x="-13" y="-16" width="26" height="16" rx="1.5" fill="'+wall+'"/><path d="M-17 -15 L0 -29 L17 -15Z" fill="'+roof+'"/><rect x="-3.5" y="-9" width="7" height="9" rx="1" fill="#5b4330"/><rect x="6" y="-12" width="5" height="5" rx="1" fill="#f6e3a1" opacity=".9"/></g>';
  }
  function tent(x,y,c){
    return '<g transform="translate('+x+' '+y+')"><path d="M-16 0 L0 -26 L16 0Z" fill="'+c+'"/><path d="M0 -26 L5 0 L-5 0Z" fill="#000" opacity=".18"/><path d="M0 -26 L0 -31" stroke="#6b5338" stroke-width="2"/></g>';
  }
  function scene(){
    var t=tone();
    return '<svg class="vl-art" viewBox="0 0 360 470" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'+
      '<defs><linearGradient id="vlsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--vl-sky1)"/><stop offset="1" style="stop-color:var(--vl-sky2)"/></linearGradient>'+
      '<linearGradient id="vlsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--vl-sea1)"/><stop offset="1" style="stop-color:var(--vl-sea2)"/></linearGradient></defs>'+
      '<rect width="360" height="470" fill="url(#vlsky)"/>'+
      '<g class="vl-sun"><circle cx="292" cy="58" r="22" fill="#fff4cf" opacity=".95"/><circle cx="292" cy="58" r="32" fill="#fff4cf" opacity=".22"/></g>'+
      '<g class="vl-moon"><circle cx="292" cy="56" r="16" fill="#f1efe2"/><circle cx="299" cy="52" r="14" fill="#2a3a64"/></g>'+
      '<g class="vl-star" fill="#fff"><circle class="vl-sp" cx="60" cy="40" r="1.4"/><circle class="vl-sp" cx="120" cy="70" r="1.1" style="animation-delay:-1s"/><circle class="vl-sp" cx="210" cy="34" r="1.3" style="animation-delay:-2s"/><circle class="vl-sp" cx="330" cy="100" r="1.1" style="animation-delay:-.5s"/></g>'+
      '<g fill="#fff" opacity=".85"><g class="vl-cloud"><ellipse cx="60" cy="52" rx="30" ry="9"/><ellipse cx="82" cy="46" rx="20" ry="9"/><ellipse cx="42" cy="47" rx="16" ry="7"/></g>'+
      '<g class="vl-cloud b" opacity=".7"><ellipse cx="0" cy="92" rx="26" ry="7"/><ellipse cx="18" cy="87" rx="16" ry="7"/></g>'+
      '<g class="vl-cloud c" opacity=".6"><ellipse cx="0" cy="30" rx="22" ry="6"/><ellipse cx="14" cy="26" rx="14" ry="6"/></g></g>'+
      '<rect y="112" width="360" height="358" fill="url(#vlsea)"/>'+
      '<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".35"><g class="vl-wave"><path d="M-30 128 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" stroke-width="2"/></g>'+
      '<g class="vl-wave b"><path d="M-30 150 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" stroke-width="1.6"/></g>'+
      '<g class="vl-wave c"><path d="M-30 424 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" stroke-width="2"/></g>'+
      '<g class="vl-wave b"><path d="M-30 404 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" stroke-width="1.6"/></g></g>'+
      '<g class="vl-boat"><path d="M24 138 h32 l-6 8 h-20z" fill="#8b6b4a"/><path d="M40 138 v-22 l14 18z" fill="#f4efe4"/><path d="M38 136 v-18 l-12 18z" fill="#e3d9c6"/></g>'+
      '<g transform="translate(0 15)"><ellipse cx="180" cy="284" rx="176" ry="144" fill="#fff" opacity=".16"/>'+
      '<ellipse cx="180" cy="280" rx="168" ry="138" fill="#e7d3a4"/>'+
      '<ellipse cx="180" cy="272" rx="148" ry="112" fill="#7fae74"/>'+
      '<ellipse cx="180" cy="264" rx="124" ry="92" fill="#8fbc80"/>'+
      '<ellipse cx="180" cy="180" rx="104" ry="34" fill="#6f9e68"/>'+
      '<path d="M180 392 Q172 340 190 300 T180 220" fill="none" stroke="#e7d3a4" stroke-width="10" stroke-linecap="round" opacity=".55"/>'+
      '<g transform="translate(0 -14)">'+tree(112,186,.9,'#4f8a5c','')+tree(246,184,1,'#5b9a66','b')+palm(300,236,.85,'c')+palm(58,244,.8,'b')+tree(150,176,.7,'#5b9a66','c')+
      house(190,182,'#efe3cf','#b9674f')+tent(222,186,'#d1a24f')+house(84,206,'#e8dcc4','#7f8fb0')+'</g>'+
      '<g fill="#bdb9ad"><ellipse cx="46" cy="372" rx="9" ry="5"/><ellipse cx="60" cy="378" rx="6" ry="3.5"/><ellipse cx="316" cy="366" rx="8" ry="4.5"/></g></g>'+
      '<rect class="vl-dim" width="360" height="470"/></svg>';
  }
  function figure(a,i){
    var h=hash(a.key),coat=COATS[h%COATS.length],skin=SKINS[(h>>>3)%SKINS.length],hat=(h>>>5)%4,dl='animation-delay:'+(-(i*0.7)).toFixed(1)+'s';
    var walking=a.st==='ok',sit=!walking,slump=a.st==='quiet',eye='#2b2420',face,mark='',head='translate(0 '+(slump?5:sit?3:0)+')'+(slump?' rotate(13 20 22)':'');
    if(a.st==='bad'){
      face='<circle cx="17" cy="14" r="1.2" fill="'+eye+'"/><circle cx="23" cy="14" r="1.2" fill="'+eye+'"/><path d="M17.5 19 Q20 16.8 22.5 19" stroke="'+eye+'" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
      mark='<path d="M4 41 V9" stroke="#6b5338" stroke-width="1.7" stroke-linecap="round"/><circle class="vl-halo" cx="10" cy="14" r="9" fill="#d4694a"/><path class="vl-flag" d="M4.8 9 L17 13 L4.8 18Z" fill="#d4694a"/>';
    }else if(a.st==='quiet'){
      face='<path d="M15.5 14 h3" stroke="'+eye+'" stroke-width="1.2" stroke-linecap="round"/><path d="M21.5 14 h3" stroke="'+eye+'" stroke-width="1.2" stroke-linecap="round"/><circle cx="20" cy="18.2" r="1.2" fill="'+eye+'" opacity=".7"/>';
      mark='<g class="vl-z" style="'+dl+'"><path d="M29 8 h4.5 l-4.5 5.5 h4.5" stroke="#fff" stroke-width="1.3" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>'+
        '<g class="vl-z b" style="'+dl+'"><path d="M34 3 h3.4 l-3.4 4.2 h3.4" stroke="#fff" stroke-width="1.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>';
    }else if(a.st==='rest'){
      face='<path d="M15.5 14.2 q1.5 1.2 3 0" stroke="'+eye+'" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M21.5 14.2 q1.5 1.2 3 0" stroke="'+eye+'" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M17.8 18 Q20 19.6 22.2 18" stroke="'+eye+'" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
    }else{
      face='<g transform="translate(1.6 0)"><circle cx="17" cy="14" r="1.2" fill="'+eye+'"/><circle cx="23" cy="14" r="1.2" fill="'+eye+'"/><path d="M16.8 17.4 Q20 21 23.2 17.4" stroke="'+eye+'" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>';
    }
    if(a.working)mark+='<g><circle class="vl-flick" cx="33" cy="31" r="8" fill="#f2c46d" opacity=".3"/><path d="M33 24.5 v2.6" stroke="#6b5338" stroke-width="1.1" stroke-linecap="round"/><rect x="30.6" y="27" width="4.8" height="7" rx="1.4" fill="#8a6a46"/><rect class="vl-flick" x="31.6" y="28.2" width="2.8" height="4.6" rx="1" fill="#ffd98a"/></g>';
    var hatS=hat===0?'<path d="M11.5 11 A8.5 8.5 0 0 1 28.5 11 Z" fill="'+coat+'"/><rect x="11" y="10" width="18" height="2.4" rx="1.2" fill="'+coat+'"/>':
      hat===1?'<path d="M12 8.5 A8 8 0 0 1 28 8.5 Q20 5 12 8.5Z" fill="#4a3a2e"/>':
      hat===2?'<circle cx="20" cy="5.4" r="3.2" fill="#4a3a2e"/><path d="M12 9 A8 8 0 0 1 28 9 Q20 6 12 9Z" fill="#4a3a2e"/>':
      '<path d="M11.5 12 A8.5 8.5 0 0 1 28.5 12 Q20 4 11.5 12Z" fill="#c9b27a"/><ellipse cx="20" cy="9.5" rx="12" ry="2" fill="#c9b27a"/>';
    var legs=sit?'<rect x="16" y="37.5" width="13" height="4.2" rx="2.1" fill="#4a3a2e"/>':
      '<rect class="vl-leg a" x="15" y="34" width="4" height="8" rx="2" fill="#4a3a2e"/><rect class="vl-leg b" x="21" y="34" width="4" height="8" rx="2" fill="#4a3a2e"/>';
    var svg='<svg class="vl-fig" viewBox="0 0 40 46" aria-hidden="true" focusable="false"><ellipse cx="20" cy="43" rx="13" ry="3" fill="#2f5a3a" opacity=".28"/>'+
      '<g class="vl-body" style="'+dl+'">'+legs+'<rect x="11" y="'+(sit?24:21)+'" width="18" height="'+(sit?16:20)+'" rx="8" fill="'+coat+'"/>'+
      '<g transform="'+head+'"><circle cx="20" cy="14" r="8.2" fill="'+skin+'"/>'+hatS+face+'</g>'+mark+'</g></svg>';
    if(!walking)return svg;
    var d=(2.6+(h%9)/10).toFixed(1),t=(15+(h>>>7)%9),ph=-((h>>>11)%t);
    return '<span class="vl-walk" style="--d:'+d+'cqw;--t:'+t+'s;--dl:'+ph+'s">'+svg+'</span>';
  }

  /* ---- views ---- */
  function chars(list){
    return list.slice(0,MAX_SHOWN).map(function(a,i){
      var c=i%4,r=Math.floor(i/4),x=COLS[c],y=ROWS[r]+(c%2?2.5:-2.5);
      return '<button class="vl-ch '+a.st+'" data-vl="agent" data-k="'+esc2(a.key)+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+esc2(a.name+': '+label(a)+(a.at?', last ran '+ago(a.at,Date.now()):''))+'">'+figure(a,i)+'<span class="vl-nm">'+esc2(a.name)+'</span></button>';
    }).join('');
  }
  function rows(list,now){
    return '<div class="vl-list" role="list" aria-label="All agents">'+list.map(function(a){
      return '<button class="vl-row" role="listitem" data-vl="agent" data-k="'+esc2(a.key)+'"><span class="m"><b>'+esc2(a.name)+'</b>'+(a.summary?'<span class="s">'+esc2(a.summary)+'</span>':'')+'<span class="w">'+(a.at?'Last ran '+esc2(ago(a.at,now)):'No run time recorded')+'</span></span><span class="vl-pill '+a.st+'">'+label(a)+'</span></button>';
    }).join('')+'</div>';
  }
  function line(list){
    if(!list.length)return 'No agents have reported yet';
    var bad=list.filter(function(a){return a.st==='bad'}).map(function(a){return a.name});
    if(bad.length){var sh=bad.length>3?bad.slice(0,2).concat([(bad.length-2)+' more']):bad;return names(sh)+(bad.length===1?' needs':' need')+' you'}
    var n=needLook(list);return list.length+' agent'+(list.length===1?'':'s')+' · '+(n?n+' need'+(n===1?'s':'')+' a look':'all well');
  }

  function card(mode,d){
    try{
      if(mode==='night'||d!==todayStr())return '';
      css();var list=agents();
      return '<section class="card vl-tcard" id="villagecard" data-td="village"><div class="td-h">My village</div><p class="vl-sum" data-vl-sum>'+esc2(line(list))+'</p>'+
        '<div class="nt-acts" style="display:flex;gap:var(--s2)"><button class="btn sm" data-vl="open">Open my village</button></div></section>';
    }catch(e){console.error(e);return ''}
  }

  function openVillage(){
    css();open=true;var now=Date.now(),list=agents(now);
    var body=list.length?
      '<div class="vl" data-tone="'+tone()+'" data-vl-scene>'+scene()+chars(list)+'</div>'+
      (list.length>MAX_SHOWN?'<p class="muted" style="font-size:13px;margin:var(--s2) 0 0">'+(list.length-MAX_SHOWN)+' more are in the list below.</p>':'')+rows(list,now):
      '<div class="empty" data-vl-empty>No agents have reported yet. When one runs, it will appear here as a small character on the island.</div>';
    sheet('<h2>My village<small>'+esc2(line(list))+'</small></h2>'+body+'<div class="row" style="margin-top:var(--s3)"><button class="btn" data-act="sheetclose">Close</button></div>');
    var c=document.querySelector('#layer .card');if(c)c.classList.add('vl-card');
    try{var cb=document.querySelector('#layer [data-act=sheetclose]');if(cb)cb.focus({preventScroll:true})}catch(e){}
  }
  function agentSheet(key){
    css();var a=agents().filter(function(x){return x.key===key})[0];if(!a)return openVillage();
    sheet('<h2>'+esc2(a.name)+'<small>'+label(a)+(a.at?' · last ran '+esc2(ago(a.at,Date.now())):'')+'</small></h2>'+
      (a.working?'<p class="vl-work" data-vl-working>Working right now</p>':'')+
      (a.st==='bad'||a.st==='quiet'?'<p class="vl-fix" data-vl-fix><b>What to do:</b> '+esc2(fixFor(a))+'</p>':'')+
      '<p class="vl-det" data-vl-sheet-sum>'+esc2(a.summary||'No summary was recorded.')+'</p>'+
      (a.detail?'<p class="vl-det" data-vl-sheet-detail>'+esc2(a.detail)+'</p>':'')+
      (a.items.length?'<ul class="vl-items">'+a.items.map(function(x){return '<li>'+(x.title?'<b>'+esc2(x.title)+'</b>':'')+(x.why?' '+esc2(x.why):'')+'</li>'}).join('')+'</ul>':'')+
      '<div class="row"><button class="btn pri" data-vl="open">Back to my village</button><button class="btn" data-act="sheetclose">Close</button></div>');
  }

  document.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-vl]');if(!b)return;
    ev.preventDefault();ev.stopPropagation();
    if(b.dataset.vl==='open')openVillage();else if(b.dataset.vl==='agent')agentSheet(b.dataset.k);
  },true);

  window.VILLAGE={card:card,open:openVillage,agents:agents};
})();
