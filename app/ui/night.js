/* Night shift layer: Today card, report sheet, questions sheet, focus control.
   Reads meta night-D, interview-D (D = logical night date) and cfg.nightFocus. Exposes window.NIGHT. */
(function(){
  'use strict';
  var FOCI=[['auto','Auto'],['dashboard','Dashboard'],['village','Village'],['algo','Algorithm']];
  var SHOWN='ld-night-shown';

  function recent(prefix){
    var t=todayStr(),y=addDays(t,-1),best=null;
    try{LD.list('meta').forEach(function(r){
      var m=new RegExp('^'+prefix+'-(\\d{4}-\\d{2}-\\d{2})$').exec(r.id||'');
      if(m&&(m[1]===t||m[1]===y)&&(!best||m[1]>best.d))best={d:m[1],r:r};
    })}catch(e){}
    return best;
  }
  function interview(){
    var b=recent('interview');if(!b)return null;
    var qs=(Array.isArray(b.r.questions)?b.r.questions:[]).filter(function(q){return q&&q.id&&q.q});
    if(!qs.length)return null;
    return {id:b.r.id,d:b.d,doc:b.r,qs:qs,answers:(b.r.answers&&typeof b.r.answers==='object')?b.r.answers:{}};
  }
  function unanswered(iv){return iv?iv.qs.filter(function(q){return !String((iv.answers||{})[q.id]||'').trim()}):[]}
  function isGh(u){return /^https:\/\/github\.com\//.test(String(u||''))}

  /* ---- safe markdown: escape everything first, then headings, bullets, bold, https links ---- */
  var LINK=/\[([^\]\n]+)\]\((https:\/\/(?:[^\s<&()"']|&amp;)+)\)|(https:\/\/(?:[^\s<&"']|&amp;)+)/g;
  function bold(s){return s.replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')}
  function inline(raw){
    var s=esc(raw),out='',last=0,m;LINK.lastIndex=0;
    while((m=LINK.exec(s))){
      out+=bold(s.slice(last,m.index));
      var url=m[2]||m[3],txt=m[1]||m[3];
      out+='<a href="'+url+'" target="_blank" rel="noopener">'+bold(txt)+'</a>';
      last=m.index+m[0].length;
    }
    return out+bold(s.slice(last));
  }
  function md(text){
    var lines=String(text||'').split(/\r?\n/),out=[],ul=false;
    function close(){if(ul){out.push('</ul>');ul=false}}
    lines.forEach(function(l){
      var h=/^(#{1,3})\s+(.*)$/.exec(l),b=/^\s*[-*]\s+(.*)$/.exec(l);
      if(h){close();out.push('<h'+(h[1].length+2)+' class="nt-h">'+inline(h[2])+'</h'+(h[1].length+2)+'>')}
      else if(b){if(!ul){out.push('<ul class="nt-ul">');ul=true}out.push('<li>'+inline(b[1])+'</li>')}
      else if(!l.trim()){close()}
      else{close();out.push('<p>'+inline(l)+'</p>')}
    });
    close();return out.join('');
  }

  function css(){
    if(document.getElementById('nt-css'))return;
    var st=document.createElement('style');st.id='nt-css';
    st.textContent=
      '.nt-card .nt-sum{margin:0 0 var(--s2);font-size:15px;overflow-wrap:anywhere}'+
      '.nt-acts{display:flex;flex-wrap:wrap;gap:var(--s2)}.nt-acts .btn{min-height:44px}'+
      '.nt-foc{margin-top:var(--s3)}.nt-foc .lbl{display:block;margin-bottom:2px}'+
      '.nt-seg{display:flex;flex-wrap:wrap;gap:0 var(--s1)}'+
      '.nt-rep{font-size:14px;line-height:1.5;overflow-wrap:anywhere;max-height:60vh;overflow-y:auto}'+
      '.nt-rep p{margin:0 0 var(--s2)}.nt-rep .nt-h{margin:var(--s3) 0 var(--s1);font-size:15px}'+
      '.nt-rep h3.nt-h{font-size:17px}.nt-rep ul{margin:0 0 var(--s2);padding-left:20px}.nt-rep a{color:var(--accent);text-decoration:underline;display:inline-flex;align-items:center;min-height:44px;min-width:44px;max-width:100%}'+
      '.nt-q{display:block;margin:0 0 var(--s3)}.nt-q b{display:block;font-weight:600;margin-bottom:var(--s1);font-size:14px}'+
      '.nt-q textarea{width:100%;min-height:76px;box-sizing:border-box}'+
      '.nt-plan{margin:0 0 var(--s2);font-size:13px}';
    document.head.appendChild(st);
  }

  function focusNow(){var f=C().nightFocus;return FOCI.some(function(x){return x[0]===f})?f:'auto'}

  function card(mode,d){
    try{
      if(mode==='night'||d!==todayStr())return '';
      var b=recent('night');if(!b)return '';
      css();
      var r=b.r,st=r.status,line=(st==='planning'||st==='running')?'Still working':st==='failed'?'Stopped early':(String(r.summary||'').trim()||'Finished');
      var iv=interview(),n=unanswered(iv).length,foc=focusNow();
      var acts=(String(r.report||'').trim()?'<button class="btn sm" data-nx="report">Read report</button>':'')+
        (isGh(r.pr)?'<button class="btn sm" data-nx="pr">Open pull request</button>':'')+
        (n?'<button class="btn sm pri" data-nx="questions">Questions for you ('+n+')</button>':'');
      var seg=FOCI.map(function(x){return '<button class="chip'+(foc===x[0]?' on':'')+'" data-nx="focus" data-v="'+x[0]+'" aria-pressed="'+(foc===x[0])+'">'+x[1]+'</button>'}).join('');
      setTimeout(autoOpen,150);
      return '<section class="card nt-card" id="nightcard" data-td="night"><div class="td-h">Night shift <small class="muted">last night</small></div>'+
        '<p class="nt-sum" data-nt="sum">'+esc(line)+'</p>'+(acts?'<div class="nt-acts">'+acts+'</div>':'')+
        '<div class="nt-foc"><span class="lbl">Tonight’s focus</span><div class="nt-seg" role="group" aria-label="Tonight’s focus">'+seg+'</div></div></section>';
    }catch(e){console.error(e);return ''}
  }

  function reportSheet(){css();
    var b=recent('night');if(!b)return;
    var r=b.r,plan=Array.isArray(r.plan)?r.plan.filter(function(p){return p&&p.task}):[];
    sheet('<h2>Night shift report<small>'+esc(dlabel(b.d))+(r.focus?' · '+esc(r.focus):'')+'</small></h2>'+
      (plan.length?'<p class="nt-plan muted">Plan: '+plan.map(function(p){return esc(p.task)}).join(' · ')+'</p>':'')+
      '<div class="nt-rep" data-nt="report">'+md(r.report||'')+'</div>'+
      '<div class="row">'+(isGh(r.pr)?'<button class="btn" data-nx="pr">Open pull request</button>':'')+'<button class="btn" data-act="sheetclose">Close</button></div>');
  }

  function questionsSheet(){css();
    var iv=interview();if(!iv)return;
    markShown(iv.id);
    sheet('<h2>Questions for you</h2><p class="muted" style="margin:0 0 var(--s3);font-size:14px">Answer by voice with Wispr Flow or type. Skip any.</p>'+
      '<div data-nt="qs" data-id="'+esc(iv.id)+'">'+iv.qs.map(function(q){
        return '<label class="nt-q"><b>'+esc(q.q)+'</b><textarea rows="3" data-qid="'+esc(q.id)+'" aria-label="'+esc(q.q)+'">'+esc((iv.answers||{})[q.id]||'')+'</textarea></label>'}).join('')+'</div>'+
      '<div class="row"><button class="btn pri" data-nx="saveans">Save answers</button><button class="btn" data-nx="later">Later</button></div>');
  }

  function saveAnswers(){
    var iv=interview();if(!iv)return closeSheet();
    var cur=LD.get('meta',iv.id)||iv.doc,old=(cur.answers&&typeof cur.answers==='object')?cur.answers:{},oldAt=cur.answeredAt,add={},n=0;
    document.querySelectorAll('#layer textarea[data-qid]').forEach(function(t){
      var v=String(t.value||'').trim();if(!v)return;
      if(v!==String(old[t.dataset.qid]||'').trim()){add[t.dataset.qid]=v;n++}
    });
    closeSheet();
    if(!n)return toast('No new answers');
    LD.write('meta',iv.id,Object.assign({},cur,{answers:Object.assign({},old,add),answeredAt:Date.now()}));
    toast('Saved '+n+' answer'+(n===1?'':'s'),{undo:function(){
      var now=LD.get('meta',iv.id)||cur,o=Object.assign({},now);
      o.answers=old;if(oldAt==null)delete o.answeredAt;else o.answeredAt=oldAt;
      LD.write('meta',iv.id,o);scheduleRender();
    }});
    scheduleRender();
  }

  function shownSet(){try{return JSON.parse(localStorage.getItem(SHOWN)||'[]')}catch(e){return []}}
  function markShown(id){try{var s=shownSet();if(s.indexOf(id)<0){s.push(id);localStorage.setItem(SHOWN,JSON.stringify(s.slice(-30)))}}catch(e){}}
  var shownMem={};
  function autoOpen(){
    try{
      if(state.view!=='today'||state.date!==todayStr()||dayPeriod()==='night')return;
      if(document.getElementById('layer')&&document.getElementById('layer').innerHTML.trim())return;
      var iv=interview();if(!iv||!unanswered(iv).length)return;
      if(shownMem[iv.id]||shownSet().indexOf(iv.id)>=0)return;
      shownMem[iv.id]=1;questionsSheet();
    }catch(e){}
  }

  document.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-nx]');if(!b)return;
    ev.preventDefault();ev.stopPropagation();
    var x=b.dataset.nx;
    if(x==='report')reportSheet();
    else if(x==='questions')questionsSheet();
    else if(x==='later')closeSheet();
    else if(x==='saveans')saveAnswers();
    else if(x==='pr'){var r=(recent('night')||{}).r;if(r&&isGh(r.pr))window.open(r.pr,'_blank','noopener')}
    else if(x==='focus'){
      var old=focusNow(),v=b.dataset.v;if(v===old)return;
      var lab=(FOCI.filter(function(f){return f[0]===v})[0]||[0,v])[1];
      saveCfg({nightFocus:v});toast('Tonight’s focus: '+lab,{undo:function(){saveCfg({nightFocus:old})}});
    }
  },true);

  try{LD.opened.then(function(){LD.onCol('meta',function(){setTimeout(autoOpen,200)})})}catch(e){}
  window.NIGHT={card:card,md:md,reportSheet:reportSheet,questionsSheet:questionsSheet,autoOpen:autoOpen};
})();
