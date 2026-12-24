/* Living Today: the water glass, filling tiles, dust and drops when something is finished, and springs between screens.
   render() rebuilds the page every time, so every value that moves is remembered here and picked up again after each render.
   Decoration only: nothing in this file writes data. With reduced motion everything is drawn once, still. */
(function(){
  'use strict';
  var RM=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var now=function(){return performance.now()};
  var cl=function(v,a,b){return Math.max(a,Math.min(b,v))};
  var ease=function(t){t=cl(t,0,1);return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2};

  /* ===================== 1. water ===================== */
  var W={key:null,shown:0,target:0,pour:0,bub:[],foam:[],last:0,cv:null,seen:false,raf:0,acc:0,h:new Float32Array(49),v:new Float32Array(49)};
  /* the surface is a row of 49 springs that pull on their neighbours: a pour, a tap or a drag makes real ripples that travel and die out */
  var NC=49;
  function surfAt(k){k=cl(k,0,1)*(NC-1);var i=Math.floor(k),f=k-i;return W.h[i]*(1-f)+W.h[Math.min(NC-1,i+1)]*f}
  function poke(k,power,wide){for(var i=0;i<NC;i++){var d=(i/(NC-1)-k)/(wide||.06);W.v[i]+=power*Math.exp(-d*d)}}
  function stepSurface(dt){
    W.acc=Math.min(W.acc+dt,.06);var i,q=1/240;
    while(W.acc>=q){W.acc-=q;var m=0;
      for(i=0;i<NC;i++){var l=W.h[i?i-1:0],r=W.h[i<NC-1?i+1:NC-1];W.v[i]+=((l+r-2*W.h[i])*5200-W.h[i]*26)*q;W.v[i]*=1-1.9*q}
      for(i=0;i<NC;i++){W.h[i]+=W.v[i]*q;m+=W.h[i]}
      m/=NC;for(i=0;i<NC;i++)W.h[i]=cl(W.h[i]-m,-11,11)}
  }
  function waterHtml(f,ticks,label){
    return '<div class="lv-water" role="img" aria-label="'+label+'"><canvas data-lv="water" data-f="'+f.toFixed(4)+'" data-t="'+ticks+'" aria-hidden="true"></canvas></div>';
  }
  function geo(w,h){
    var top=h*.31,bot=h-9,tw=w*.66,bw=w*.5,cx=w*.46;
    return {top:top,bot:bot,cx:cx,half:function(y){var k=(y-top)/(bot-top);return (tw+(bw-tw)*k)/2}};
  }
  function glassPath(c,g,inset){
    var t=g.half(g.top)-inset,b=g.half(g.bot)-inset,r=10,x=g.cx,y0=g.top,y1=g.bot-inset;
    c.beginPath();c.moveTo(x-t,y0);c.lineTo(x-b-1,y1-r);c.quadraticCurveTo(x-b,y1,x-b+r,y1);
    c.lineTo(x+b-r,y1);c.quadraticCurveTo(x+b,y1,x+b+1,y1-r);c.lineTo(x+t,y0);
  }
  function drawWater(t){
    var cv=W.cv;if(!cv||!cv.isConnected)return;
    var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    var d=Math.min(window.devicePixelRatio||1,2);
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    var c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    var g=geo(w,h),H=g.bot-g.top,f=cl(W.shown,0,1)*.9,ly=g.bot-H*f,s=t/1000,amp=f>0?1.1:0,i;
    var X0=g.cx-g.half(g.top),XW=2*g.half(g.top);
    var wave=function(x,p,k){return Math.sin(x*.055+s*2.1*k+p)*amp+Math.sin(x*.11-s*1.5+p*2)*amp*.45+surfAt((x-X0)/XW)*(p?.55:1)};
    /* glow under the glass */
    var gl=c.createRadialGradient(g.cx,g.bot,4,g.cx,g.bot,w*.42);gl.addColorStop(0,'rgba(108,176,190,'+(.10+.16*f)+')');gl.addColorStop(1,'rgba(108,176,190,0)');
    c.save();c.translate(0,g.bot);c.scale(1,.2);c.translate(0,-g.bot);c.fillStyle=gl;c.fillRect(0,g.bot-w,w,w*2);c.restore();
    /* body of the glass */
    glassPath(c,g,0);c.closePath();c.fillStyle='rgba(214,232,232,.05)';c.fill();
    c.save();glassPath(c,g,3);c.closePath();c.clip();
    if(f>0){
      var L=g.cx-g.half(g.top),R=g.cx+g.half(g.top),x;
      var surf=function(p,k,off){c.beginPath();c.moveTo(L,g.bot+4);for(x=L;x<=R;x+=2)c.lineTo(x,ly+off+wave(x,p,k));c.lineTo(R,g.bot+4);c.closePath()};
      surf(2.2,-.8,-2.5);c.fillStyle='rgba(168,216,222,.45)';c.fill();
      var gr=c.createLinearGradient(0,ly,0,g.bot);gr.addColorStop(0,'#8cc8d2');gr.addColorStop(.35,'#5a9fb3');gr.addColorStop(1,'#2a6180');
      surf(0,1,0);c.fillStyle=gr;c.fill();
      /* light bending through the water */
      c.globalCompositeOperation='lighter';
      for(i=0;i<3;i++){
        var bx=g.cx-34+i*30+Math.sin(s*.7+i*2)*7,lg=c.createLinearGradient(bx-9,0,bx+9,0);
        lg.addColorStop(0,'rgba(170,226,236,0)');lg.addColorStop(.5,'rgba(170,226,236,.10)');lg.addColorStop(1,'rgba(170,226,236,0)');
        c.fillStyle=lg;c.fillRect(bx-9,ly+5,18,g.bot-ly);
      }
      c.globalCompositeOperation='source-over';
      for(i=0;i<W.bub.length;i++){var b=W.bub[i];
        c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fillStyle='rgba(226,246,250,'+(.22*b.a)+')';c.fill();
        c.lineWidth=.8;c.strokeStyle='rgba(236,250,252,'+(.7*b.a)+')';c.stroke();}
      for(i=0;i<W.foam.length;i++){var q=W.foam[i];
        c.beginPath();c.arc(q.x,ly+wave(q.x,0,1)-q.r*.3,q.r,0,7);c.fillStyle='rgba(232,248,250,'+(.34*q.a)+')';c.fill();}
      c.beginPath();for(x=L;x<=R;x+=2){var yy=ly+wave(x,0,1);if(x===L)c.moveTo(x,yy);else c.lineTo(x,yy)}
      c.lineWidth=1.6;c.strokeStyle='rgba(222,245,248,.85)';c.stroke();
    }
    c.restore();
    /* measuring marks */
    var n=+cv.dataset.t||0;
    for(i=1;i<=n;i++){var ty=g.bot-H*.9*i/n,hx=g.cx+g.half(ty)-3,big=i%2===0;
      c.beginPath();c.moveTo(hx,ty);c.lineTo(hx-(big?12:7),ty);c.lineWidth=1.3;c.strokeStyle='rgba(238,244,240,'+(big?.62:.36)+')';c.stroke();}
    /* glass edges and shine */
    glassPath(c,g,0);c.lineWidth=2;c.strokeStyle='rgba(226,238,236,.55)';c.stroke();
    c.beginPath();c.ellipse(g.cx,g.top,g.half(g.top),4.5,0,0,7);c.lineWidth=1.5;c.strokeStyle='rgba(236,246,244,.5)';c.stroke();
    var sx=g.cx-g.half(g.top)+10;c.beginPath();c.moveTo(sx,g.top+16);c.lineTo(sx+(g.half(g.top)-g.half(g.bot))*.72,g.bot-26);
    c.lineWidth=5;c.lineCap='round';c.strokeStyle='rgba(255,255,255,.13)';c.stroke();c.lineCap='butt';
    if(W.pour>0)drawJug(c,g,ly,w,s);
  }
  /* pour runs 0..1: in, tilt, stream, back out */
  function drawJug(c,g,ly,w,s){
    var p=W.pour,inn=ease(p/.2),out=ease((p-.84)/.16),a=inn*(1-out),tilt=ease((p-.08)/.2)*(1-ease((p-.8)/.14));
    var sx=g.cx+4,sy=g.top-13,on=cl((p-.24)/.08,0,1)*(1-cl((p-.78)/.06,0,1));
    if(on>0){
      var y0=sy+2,y1=ly-1,wd=2.6*on;
      if(p>.78)y0+= (y1-y0)*cl((p-.78)/.06,0,1);
      var lg=c.createLinearGradient(0,y0,0,y1);lg.addColorStop(0,'rgba(178,224,232,.9)');lg.addColorStop(1,'rgba(132,196,210,.75)');
      c.beginPath();c.moveTo(sx-wd,y0);
      c.bezierCurveTo(sx-wd-3,y0+10,sx-wd*.7+Math.sin(s*17)*1.1,(y0+y1)/2,sx-wd*.8,y1);
      c.lineTo(sx+wd*.8,y1);c.bezierCurveTo(sx+wd*.7+Math.sin(s*17+1)*1.1,(y0+y1)/2,sx+wd-2,y0+10,sx+wd,y0);
      c.closePath();c.fillStyle=lg;c.fill();
    }
    c.save();c.globalAlpha=a;c.translate(sx+(1-inn)*18+out*18,sy-(1-inn)*8-out*8);c.rotate(-.18-tilt*.72);c.scale(.86,.86);
    /* the spout is the origin; the jug sits up and to the right of it */
    var body=function(){c.beginPath();c.moveTo(0,0);c.lineTo(40,0);c.lineTo(37,33);c.quadraticCurveTo(36,37,32,37);c.lineTo(12,37);c.quadraticCurveTo(8,37,7,33);c.closePath()};
    c.save();body();c.clip();
    c.rotate(.18+tilt*.72);c.fillStyle='rgba(120,186,202,.85)';c.fillRect(-40,1.5+(1-tilt)*9,120,90);c.restore();
    body();c.fillStyle='rgba(226,240,240,.10)';c.fill();c.lineWidth=1.8;c.strokeStyle='rgba(232,242,240,.8)';c.stroke();
    c.beginPath();c.moveTo(39.5,7);c.bezierCurveTo(56,6,54,30,37.5,27);c.lineWidth=3;c.strokeStyle='rgba(232,242,240,.6)';c.stroke();
    c.restore();
  }
  function stepWater(t){
    var dt=cl((t-W.last)/1000,0,.05);W.last=t;
    var cv=W.cv,g=geo(cv.clientWidth,cv.clientHeight),H=g.bot-g.top,ly=g.bot-H*.9*cl(W.shown,0,1);
    if(W.pour>0){
      W.pour+=dt/1.6;
      if(W.pour>.26&&W.pour<.82){
        var left=(.82-W.pour)*1.6,dx=W.target-W.shown;
        W.shown+=dx*cl(dt/Math.max(left,.06),0,1);poke(.5+4/(2*g.half(g.top)),(150+Math.random()*190)*dt*60*.16*(Math.random()<.5?1.25:.8),.045);
        if(Math.random()<.75)W.bub.push({x:g.cx+4+(Math.random()-.5)*16,y:ly+6+Math.random()*Math.min(46,g.bot-ly-10),r:.8+Math.random()*2.5,v:16+Math.random()*28,a:1,p:Math.random()*6});
        if(W.foam.length<26)W.foam.push({x:g.cx+4+(Math.random()-.5)*g.half(ly)*1.5,r:2+Math.random()*4,a:1});
      }
      if(W.pour>=1)W.pour=0;
    }else{var dn=(W.target-W.shown)*Math.min(1,dt*5);if(Math.abs(dn)>.0004){poke(0,dn*900,.2);poke(1,-dn*900,.2)}W.shown+=dn}
    stepSurface(dt);
    if(Math.abs(W.target-W.shown)<.0005)W.shown=W.target;
    /* a lone bubble now and then */
    if(!W.pour&&W.shown>.08&&Math.random()<dt*.5)W.bub.push({x:g.cx+(Math.random()-.5)*g.half(g.bot)*1.3,y:g.bot-8,r:.8+Math.random()*1.4,v:12+Math.random()*10,a:.8,p:Math.random()*6});
    W.bub=W.bub.filter(function(b){b.y-=b.v*dt;b.x+=Math.sin(t/260+b.p)*dt*7;if(b.y<ly+2)b.a-=dt*7;return b.a>0});
    W.foam=W.foam.filter(function(q){q.a-=dt*.55;q.x+=(q.x-g.cx)*dt*.12;return q.a>0});
  }
  function live(){return W.cv&&W.cv.isConnected&&W.seen&&!document.hidden&&!RM.matches}
  function loop(t){
    W.raf=0;if(!live())return;
    stepWater(t);drawWater(t);
    W.raf=requestAnimationFrame(loop);
  }
  function kick(){if(!W.raf&&live()){W.last=now();W.raf=requestAnimationFrame(loop)}}
  var io=window.IntersectionObserver?new IntersectionObserver(function(es){es.forEach(function(e){if(e.target===W.cv)W.seen=e.isIntersecting});kick()}):null;
  function water(){
    var cv=document.querySelector('canvas[data-lv="water"]');
    if(!cv){W.cv=null;return}
    var f=cl(+cv.dataset.f||0,0,1),k=state.date;
    if(W.cv!==cv){if(io&&W.cv)io.unobserve(W.cv);W.cv=cv;if(io)io.observe(cv);else W.seen=true}
    if(W.key!==k||RM.matches){W.key=k;W.shown=W.target=f;W.pour=0;W.bub=[];W.foam=[];W.h.fill(0);W.v.fill(0)}
    else if(f>W.target+1e-4){W.target=f;W.pour=W.pour>.24&&W.pour<.82?.3:(W.pour>0&&W.pour<=.24?W.pour:.001)}
    else if(f<W.target-1e-4){W.target=f;W.pour=0;if(!RM.matches){poke(.2,120,.15);poke(.8,-120,.15)}}
    drawWater(now());kick();
  }
  /* touch the glass and the water answers; drag across it and it sloshes. Only looks: nothing is logged. */
  function touch(ev,power){
    if(!live()||ev.target!==W.cv)return;var b=W.cv.getBoundingClientRect(),g=geo(b.width,b.height),k=(ev.clientX-b.left-(g.cx-g.half(g.top)))/(2*g.half(g.top));
    if(k>-.1&&k<1.1)poke(cl(k,0,1),power,.07);
  }
  document.addEventListener('pointerdown',function(ev){touch(ev,260)},{passive:true});
  document.addEventListener('pointermove',function(ev){touch(ev,cl(ev.movementY*4+Math.abs(ev.movementX)*3,-90,90))},{passive:true});
  document.addEventListener('visibilitychange',kick);
  window.addEventListener('resize',function(){if(W.cv)drawWater(now())});

  /* ===================== 3. tiles, ring and bar move from where they were ===================== */
  var fPrev={};
  var TW=950;
  function tween(el,key,prop,val,zero){
    var o=fPrev[key];if(zero!=null&&!RM.matches)o={v:zero,t:0,from:zero};fPrev[key]={v:val,t:now(),from:o&&o.v!==val?o.v:(o&&now()-o.t<TW?o.from:val)};
    var s=fPrev[key];if(o&&o.v===val)s.t=o.t;
    if(RM.matches||s.from===val||now()-s.t>TW)return;
    el.style.transition='none';el.style.setProperty(prop,s.from);el.getBoundingClientRect();el.style.transition='';el.style.setProperty(prop,val);
  }
  var TINT={water:'#2f6a80',protein:'#7d4f42',cfa:'#54497d',study:'#6f5c2f',gym:'#7a4a3e',creatine:'#3f5f7a',mobility:'#3d6b55',wake:'#7a6335',bed:'#3c4676',alcohol:'#6b4263',clean:'#3f6a62',meal:'#6f5c2f'};
  function frac(i,d,tot,T,dd){
    if(i.done)return 1;if(i.skipped)return 0;
    var v=i.k==='water'?tot.water/T.waterMl:i.k==='protein'?tot.p/T.protein:i.k==='cfa'?(dd.cfaMin||0)/T.cfaMin:i.k==='study'?(dd.studyMin||0)/T.studyMin:0;
    return cl(v||0,0,.96);
  }
  function fillHtml(i,d,tot,T,dd){return '<i class="lv-fill" data-lvk="'+i.k+'" aria-hidden="true" style="--f:'+frac(i,d,tot,T,dd).toFixed(3)+';--c:'+(TINT[i.k]||'#3d6b55')+'"></i>'}
  function fills(open){
    var d=state.date;
    document.querySelectorAll('.lv-fill').forEach(function(e){tween(e,d+'#t'+e.dataset.lvk,'--f',e.style.getPropertyValue('--f').trim(),open?'0':null)});
    document.querySelectorAll('.bn-ring .v').forEach(function(e,i){tween(e,d+'#r'+i,'stroke-dashoffset',e.getAttribute('stroke-dashoffset'),open?e.getAttribute('stroke-dasharray'):null)});
    var b=document.querySelector('.bn-cprog .bn-bar i');if(b)tween(b,d+'#bar','width',b.style.width,open?'0%':null);
  }

  /* ===================== 4. dust and drops ===================== */
  var D={cv:null,ps:[],last:0};
  function dustLoop(t){
    var dt=cl((t-D.last)/1000,0,.04);D.last=t;var c=D.cv.getContext('2d'),r=D.d;
    c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,innerWidth,innerHeight);
    D.ps=D.ps.filter(function(p){
      p.w-=dt;if(p.w>0){c.globalAlpha=p.o;c.fillStyle=p.c;c.fillRect(p.x,p.y,p.r,p.r);return true}
      p.l-=dt;if(p.l<=0)return false;p.vy+=p.g*dt;p.x+=(p.vx+(p.drop?0:Math.sin(t/130+p.s)*14))*dt;p.y+=p.vy*dt;
      c.globalAlpha=cl(p.l/p.m,0,1)*p.o;c.fillStyle=p.c;
      if(p.drop){var sp=Math.hypot(p.vx,p.vy);c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.vy,p.vx));c.beginPath();c.ellipse(0,0,p.r*(1+sp/260),p.r,0,0,7);c.fill();c.restore()}
      else c.fillRect(p.x,p.y,p.r,p.r);
      return true;
    });
    if(D.ps.length)requestAnimationFrame(dustLoop);else{D.cv.remove();D.cv=null}
  }
  function spawn(ps){
    if(RM.matches||!ps.length)return;D.ps=D.ps.concat(ps).slice(-700);
    if(!D.cv){
      var cv=document.createElement('canvas');cv.className='lv-dust';cv.setAttribute('aria-hidden','true');D.d=Math.min(devicePixelRatio||1,2);
      cv.width=innerWidth*D.d;cv.height=innerHeight*D.d;document.body.appendChild(cv);D.cv=cv;D.last=now();requestAnimationFrame(dustLoop);
    }
  }
  /* the words themselves are sampled, so the text is what turns to dust */
  function dissolve(el){
    var b=el.getBoundingClientRect(),cs=getComputedStyle(el),tx=(el.textContent||'').trim();if(!tx||b.width<4)return;
    var w=Math.ceil(Math.min(b.width,560)),h=Math.ceil(Math.min(b.height,80)),o=document.createElement('canvas');o.width=w;o.height=h;
    var c=o.getContext('2d',{willReadFrequently:true}),fs=parseFloat(cs.fontSize)||15,lh=parseFloat(cs.lineHeight)||fs*1.3;
    c.font=cs.fontWeight+' '+fs+'px '+cs.fontFamily;c.fillStyle='#fff';c.textBaseline='middle';
    var line='',y=lh/2;tx.split(/\s+/).forEach(function(q){var n=line?line+' '+q:q;if(c.measureText(n).width>w&&line){c.fillText(line,0,y);y+=lh;line=q}else line=n});c.fillText(line,0,y);
    var im=c.getImageData(0,0,w,h).data,ps=[],x,yy;
    for(yy=0;yy<h;yy++)for(x=0;x<w;x++)if(im[(yy*w+x)*4+3]>110)ps.push([x,yy]);
    var keep=Math.min(1,640/ps.length);
    spawn(ps.filter(function(){return Math.random()<keep}).map(function(q){var l=.45+Math.random()*.5;
      return {x:b.left+q[0],y:b.top+q[1],w:q[0]/w*.3,vx:22+Math.random()*46,vy:-12-Math.random()*26,g:-22,r:.9+Math.random()*.7,l:l,m:l,o:.95,s:Math.random()*6,c:Math.random()<.25?'#c9dcc2':'#eeeae0'}}));
  }
  function light(h){h=/^#[0-9a-f]{6}$/i.test(h||'')?h:'#3d6b55';return 'rgb('+[1,3,5].map(function(i){return Math.round(parseInt(h.substr(i,2),16)*.62+97)}).join(',')+')'}
  function drops(b,col){
    var ps=[],i;for(i=0;i<18;i++){var a=-Math.PI*(.08+.84*Math.random()),v=90+Math.random()*170,l=.5+Math.random()*.4;
      ps.push({drop:1,x:b.left+b.width/2,y:b.top+b.height/2,w:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:520,r:1.2+Math.random()*2,l:l,m:l,o:.95,s:0,c:i%3?col:'#eeeae0'})}
    spawn(ps);
  }
  document.addEventListener('click',function(ev){
    var t=ev.target.closest&&ev.target.closest('[data-act="tododone"],.bn-item[data-act="habit"]');if(!t||RM.matches)return;
    try{
      if(t.dataset.act==='habit'){if(!t.classList.contains('done')){var k=t.querySelector('.bn-tick');if(k){var F=t.parentNode.querySelector('.lv-fill'),c0=F&&F.style.getPropertyValue('--c').trim();drops(k.getBoundingClientRect(),light(c0))}}return}
      var x=(state.todos||[]).find(function(z){return z.id===t.dataset.id});if(!x||x.done)return;
      var row=t.closest('.li,.mx'),el=row&&(row.querySelector('.m b')||row.querySelector('b,span'));if(el)dissolve(el);
    }catch(e){}
  },true);

  /* ===================== 5. springs: screens, tab marker, sheets, ticks ===================== */
  /* one damped spring written as a CSS linear() curve, so the browser can run it on its own thread */
  function spring(z,w){var o=[],i,t,wd=w*Math.sqrt(1-z*z);for(i=0;i<=40;i++){t=i/40;o.push((i===40?1:1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))).toFixed(4))}return 'linear('+o.join(',')+')'}
  var OK=!!(window.CSS&&CSS.supports&&CSS.supports('transition-timing-function','linear(0,1)')),SOFT=OK?spring(.82,8.5):'cubic-bezier(.2,.9,.25,1)',POP=OK?spring(.5,13):'cubic-bezier(.2,1.5,.4,1)';
  document.documentElement.style.setProperty('--soft',SOFT);document.documentElement.style.setProperty('--pop',POP);
  function run(el,kf,o){if(!el||!el.animate||RM.matches)return;try{return el.animate(kf,o)}catch(e){}}
  var V={view:null,at:-1e9,tab:null,done:{}};
  /* a render in the middle of a move rebuilds the elements, so the move is picked up at the same moment instead of starting again */
  function screen(open){
    var el=now()-V.at;if(open)el=0;if(el>1300)return;
    var n=0,H=innerHeight;document.querySelectorAll('#app .card').forEach(function(c){
      if(n>8||c.parentElement.closest('.card'))return;var b=c.getBoundingClientRect();if(b.top>H||b.bottom<0)return;
      var a=run(c,[{opacity:0,transform:'translateY(34px) scale(.975)'},{opacity:1,offset:.35},{opacity:1,transform:'none'}],{duration:780,delay:n*48,easing:SOFT,fill:'backwards'});
      if(a&&el)a.currentTime=el;n++});
  }
  function marker(){
    var b=document.querySelector('#tabs button[aria-selected="true"]');if(!b)return;
    var k=b.dataset.v,r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=V.tab;
    if(o&&o.k!==k){V.tab={k:k,x:x,y:y,fx:o.x,fy:o.y,t:now()};o=V.tab}else if(!o){V.tab={k:k,x:x,y:y,t:-1e9};return}
    var e=now()-o.t;if(e>620||o.fx==null)return;
    var a=run(b,[{transform:'translate('+(o.fx-x)+'px,'+(o.fy-y)+'px)'},{transform:'none'}],{duration:620,easing:SOFT,pseudoElement:'::after'}),
      i=run(b.querySelector('svg'),[{transform:'scale(.78)'},{transform:'none'}],{duration:620,easing:POP});
    if(a)a.currentTime=e;if(i)i.currentTime=e;
  }
  function ticked(){
    document.querySelectorAll('.bn-close .bn-row2').forEach(function(r){
      var f=r.querySelector('.lv-fill'),b=r.querySelector('.bn-item');if(!f||!b)return;var k=state.date+'#'+f.dataset.lvk,is=b.classList.contains('done'),o=V.done[k];
      if(!o||o.is!==is)V.done[k]=o={is:is,t:o&&is?now():-1e9};
      var e=now()-o.t;if(e>700)return;
      [run(r,[{transform:'scale(.955)'},{transform:'none'}],{duration:700,easing:POP}),run(r.querySelector('.bn-tick'),[{transform:'scale(.4)'},{transform:'none'}],{duration:700,easing:POP})].forEach(function(a){if(a)a.currentTime=e});
    });
  }
  var LY=document.getElementById('layer');
  if(LY&&window.MutationObserver){var had=!!LY.firstChild;new MutationObserver(function(){
    var sh=LY.querySelector('.sheet');if(sh&&!had){
      run(sh,[{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'});
      run(sh.querySelector('.card'),[{transform:'translateY(46px) scale(.96)'},{transform:'none'}],{duration:640,easing:SOFT})}
    had=!!sh}).observe(LY,{childList:true})}

  /* index.html holds redraws back until 140 ms after the finger lifts, so a redraw can never swallow a tap. Once the click has been
     handled that wait has no use, so the redraw happens at once and the motion starts under the finger. */
  window.addEventListener('click',function(){
    try{
      if(!pendingRender)return;var e=document.activeElement;
      if(e&&document.getElementById('app').contains(e)&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)&&e.type!=='checkbox')return;
      pressed=false;render();
    }catch(x){}
  });
  function after(){
    var v=state.view,open=v!==V.view;V.view=v;if(open)V.at=now();
    [water,function(){fills(open&&v==='today')},function(){screen(open)},marker,ticked].forEach(function(f){try{f()}catch(e){}});
  }
  if(typeof window.render==='function'&&!window.render.__lv){
    var r0=window.render;window.render=function(){var r=r0.apply(this,arguments);after();return r};window.render.__lv=1;window.render.__r4=1;
  }
  window.LIVING={water:waterHtml,fill:fillHtml,_w:W,_d:D};
})();
