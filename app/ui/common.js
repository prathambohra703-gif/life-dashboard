/* Shared UI components. Plain functions returning HTML strings; nothing runs on load. See DESIGN.md. */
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
})();
