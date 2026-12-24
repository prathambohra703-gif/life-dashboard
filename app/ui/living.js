/* Living Today: the water glass, the habit landscape, filling tiles, and dust when something is finished.
   render() rebuilds the page every time, so every value that moves is remembered here and picked up again after each render.
   Decoration only: nothing in this file writes data. With reduced motion everything is drawn once, still. */
(function(){
  'use strict';
  var RM=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var now=function(){return performance.now()};
  var cl=function(v,a,b){return Math.max(a,Math.min(b,v))};
  var ease=function(t){t=cl(t,0,1);return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2};

  /* ===================== 1. water ===================== */
  var W={key:null,shown:0,target:0,pour:0,slosh:0,bub:[],foam:[],last:0,cv:null,seen:false,raf:0};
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
    var g=geo(w,h),H=g.bot-g.top,f=cl(W.shown,0,1)*.9,ly=g.bot-H*f,s=t/1000,amp=f>0?1.3+W.slosh*5:0,i;
    var wave=function(x,p,k){return Math.sin(x*.055+s*2.1*k+p)*amp+Math.sin(x*.11-s*1.5+p*2)*amp*.45};
    /* glow under the glass */
    var gl=c.createRadialGradient(g.cx,g.bot,4,g.cx,g.bot,w*.42);gl.addColorStop(0,'rgba(108,176,190,'+(.10+.16*f)+')');gl.addColorStop(1,'rgba(108,176,190,0)');
    c.save();c.translate(0,g.bot);c.scale(1,.2);c.translate(0,-g.bot);c.fillStyle=gl;c.fillRect(0,g.bot-w,w,w*2);c.restore();
    /* body of the glass */
    glassPath(c,g,0);c.closePath();c.fillStyle='rgba(214,232,232,.05)';c.fill();
    c.save();glassPath(c,g,3);c.closePath();c.clip();
    if(f>0){
      var L=g.cx-g.half(g.top),R=g.cx+g.half(g.top),x;
      var surf=function(p,k,off){c.beginPath();c.moveTo(L,g.bot+4);for(x=L;x<=R;x+=3)c.lineTo(x,ly+off+wave(x,p,k));c.lineTo(R,g.bot+4);c.closePath()};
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
      c.beginPath();for(x=L;x<=R;x+=3){var yy=ly+wave(x,0,1);if(x===L)c.moveTo(x,yy);else c.lineTo(x,yy)}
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
      W.pour+=dt/1.75;
      if(W.pour>.26&&W.pour<.82){
        var left=(.82-W.pour)*1.75,dx=W.target-W.shown;
        W.shown+=dx*cl(dt/Math.max(left,.06),0,1);W.slosh=Math.min(1,W.slosh+dt*2.4);
        if(Math.random()<.75)W.bub.push({x:g.cx+4+(Math.random()-.5)*16,y:ly+6+Math.random()*Math.min(46,g.bot-ly-10),r:.8+Math.random()*2.5,v:16+Math.random()*28,a:1,p:Math.random()*6});
        if(W.foam.length<26)W.foam.push({x:g.cx+4+(Math.random()-.5)*g.half(ly)*1.5,r:2+Math.random()*4,a:1});
      }
      if(W.pour>=1)W.pour=0;
    }else W.shown+=(W.target-W.shown)*Math.min(1,dt*5);
    if(Math.abs(W.target-W.shown)<.0005)W.shown=W.target;
    W.slosh*=Math.exp(-dt*1.5);
    /* a lone bubble now and then */
    if(!W.pour&&W.shown>.08&&Math.random()<dt*.5)W.bub.push({x:g.cx+(Math.random()-.5)*g.half(g.bot)*1.3,y:g.bot-8,r:.8+Math.random()*1.4,v:12+Math.random()*10,a:.8,p:Math.random()*6});
    W.bub=W.bub.filter(function(b){b.y-=b.v*dt;b.x+=Math.sin(t/260+b.p)*dt*7;if(b.y<ly+2)b.a-=dt*7;return b.a>0});
    W.foam=W.foam.filter(function(q){q.a-=dt*.55;q.x+=(q.x-g.cx)*dt*.12;return q.a>0});
  }
  function live(){return W.cv&&W.cv.isConnected&&W.seen&&!document.hidden&&!RM.matches}
  function loop(t){
    W.raf=0;if(!live())return;
    var busy=W.pour>0||W.slosh>.04||W.shown!==W.target;
    if(busy||t-W.last>=31){stepWater(t);drawWater(t)}
    W.raf=requestAnimationFrame(loop);
  }
  function kick(){if(!W.raf&&live()){W.last=now();W.raf=requestAnimationFrame(loop)}}
  var io=window.IntersectionObserver?new IntersectionObserver(function(es){es.forEach(function(e){if(e.target===W.cv)W.seen=e.isIntersecting});kick()}):null;
  function water(){
    var cv=document.querySelector('canvas[data-lv="water"]');
    if(!cv){W.cv=null;return}
    var f=cl(+cv.dataset.f||0,0,1),k=state.date;
    if(W.cv!==cv){if(io&&W.cv)io.unobserve(W.cv);W.cv=cv;if(io)io.observe(cv);else W.seen=true}
    if(W.key!==k||RM.matches){W.key=k;W.shown=W.target=f;W.pour=0;W.slosh=0;W.bub=[];W.foam=[]}
    else if(f>W.target+1e-4){W.target=f;W.pour=W.pour>.24&&W.pour<.82?.3:(W.pour>0&&W.pour<=.24?W.pour:.001)}
    else if(f<W.target-1e-4){W.target=f;W.pour=0;W.slosh=.6}
    drawWater(now());kick();
  }
  document.addEventListener('visibilitychange',kick);
  window.addEventListener('resize',function(){if(W.cv)drawWater(now())});

  /* ===================== 2. landscape: one flower for each of today's habits ===================== */
  var SKY={
    dawn:{sky:'#1c2836 0%,#3d4353 46%,#8a6660 76%,#cf9470 100%',far:'#4c5a58',mid:'#35544a',near:'#24423a',lake:'#b98a72',tree:'#2a463d',orb:'#f3c58c',orbY:46},
    day:{sky:'#1b3540 0%,#2b535d 50%,#58878a 80%,#9dbfae 100%',far:'#628c78',mid:'#47765a',near:'#2f5b44',lake:'#8fc0c8',tree:'#355f4a',orb:'#f4dfa0',orbY:20},
    dusk:{sky:'#1b1c30 0%,#3b3049 46%,#87505a 76%,#d58a5c 100%',far:'#544e5c',mid:'#374a48',near:'#253c38',lake:'#c07d66',tree:'#2a3d3b',orb:'#f0a56a',orbY:50},
    night:{sky:'#0a111d 0%,#101d30 55%,#1a3247 100%',far:'#1f3a41',mid:'#183230',near:'#122724',lake:'#2c4f66',tree:'#132b2b',orb:'#e8ecdf',orbY:18}
  };
  var PET=['#e9a59b','#b9a6e0','#f0cf86','#e58fa8','#a9cfe6','#f3ead6'];
  function skyNow(){var h=new Date().getHours()+new Date().getMinutes()/60;return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<19?'dusk':'night'}
  var hill=function(x,w,b,a,p){return b+Math.sin(x/w*Math.PI*1.7+p)*a+Math.sin(x/w*Math.PI*4.1+p*2)*a*.28};
  function hillPath(w,h,b,a,p){var d='M0 '+h,x;for(x=0;x<=w;x+=w/40)d+='L'+x.toFixed(1)+' '+hill(x,w,b,a,p).toFixed(1);return d+'L'+w+' '+h+'Z'}
  function tree(x,y,s,c){return '<path d="M'+x+' '+(y-26*s)+'l'+7*s+' '+12*s+'h-'+3*s+'l'+6*s+' '+13*s+'h-'+20*s+'l'+6*s+' -'+13*s+'h-'+3*s+'z" fill="'+c+'"/>'}
  function bloom(kind,col){
    var i,o='';
    if(kind===0){for(i=0;i<8;i++)o+='<ellipse cx="0" cy="-6.6" rx="2.7" ry="5" fill="'+col+'" transform="rotate('+i*45+')"/>';return o+'<circle r="3.1" fill="#f4d27a"/>'}
    if(kind===1)return '<path d="M-6 -9q-1.500 13 6 13t6 -13l-3.200 4.200L0 -11l-2.800 6.200z" fill="'+col+'"/><path d="M0 -11l2.800 6.200L6 -9q1.500 13 -6 13z" fill="rgba(0,0,0,.12)"/>';
    if(kind===2){for(i=0;i<6;i++)o+='<ellipse cx="'+(i%2?2.1:-2.1)+'" cy="'+(3-i*3.6)+'" rx="'+(3.7-i*.4)+'" ry="2.5" fill="'+col+'"/>';return o}
    for(i=0;i<5;i++)o+='<circle cx="0" cy="-5" r="4.300" fill="'+col+'" transform="rotate('+i*72+')"/>';
    return o+'<circle r="2.700" fill="#4b3a4d"/><circle r="1.100" fill="#f4d27a"/>';
  }
  var bPrev={},bAt={};
  function sceneHtml(d,items){
    var nm=skyNow(),P=SKY[nm],small=window.innerWidth<700,w=small?380:1180,h=small?150:190,t=now(),lt='-'+(t/1000).toFixed(2)+'s';
    var act=items.filter(function(i){return !i.skipped&&!(i.optional&&!i.done)}),n=act.length,done=0,i,fl='';
    var pf=small?14:7,nb=h*.8,x0=w*(small?.05:.3),x1=w*(small?.95:.97);
    act.forEach(function(it,k){
      var x=x0+(x1-x0)*(n>1?k/(n-1):.5)+((k*37)%11-5)*(small?.4:1.4),y=hill(x,w,nb,pf,.6)+4+((k*53)%9),tall=(small?30:40)+((k*29)%5)*(small?3:5),key=d+'#'+it.k;
      var was=bPrev[key];bPrev[key]=!!it.done;if(it.done)done++;
      if(it.done&&was===false)bAt[key]=t;
      if(!it.done)delete bAt[key];
      var el=bAt[key]!=null?t-bAt[key]:1e9,grow=el<1500&&!RM.matches,ht=it.done?tall:tall*.42,sc=small?1.05:1.3;
      fl+='<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><g class="lv-sway" style="animation-delay:'+(-(t/1000)-k*.7).toFixed(2)+'s">'+
        '<g'+(grow?' class="lv-grow" style="animation-delay:-'+Math.round(el)+'ms"':'')+'>'+
        '<path d="M0 0Q'+(k%2?2.5:-2.5)+' '+(-ht/2).toFixed(1)+' 0 '+(-ht).toFixed(1)+'" stroke="'+(nm==='night'?'#4d7d63':'#79ab7f')+'" stroke-width="1.900" fill="none" stroke-linecap="round"/>'+
        '<path d="M0 '+(-ht*.3).toFixed(1)+'q7 -1 9 -7q-8 0 -9 7M0 '+(-ht*.42).toFixed(1)+'q-7 -1 -9 -7q8 0 9 7" fill="'+(nm==='night'?'#3f6d55':'#6b9f75')+'"/></g>'+
        '<g transform="translate(0 '+(-ht).toFixed(1)+') scale('+sc+')">'+(it.done
          ?'<g'+(grow?' class="lv-bloom" style="animation-delay:'+Math.round(260-el)+'ms"':'')+'>'+bloom(k%4,PET[k%PET.length])+'</g>'
          :'<ellipse cy="-1.500" rx="2.200" ry="3.200" fill="#8fbb8c"/>')+'</g></g></g>';
    });
    var stars='';if(nm==='night')for(i=0;i<(small?26:60);i++)stars+='<i style="left:'+((i*61.8)%100).toFixed(1)+'%;top:'+((i*37.3)%62).toFixed(1)+'%;animation-delay:'+(-(t/1000)-i*.37).toFixed(2)+'s"'+(i%5?'':' class="b"')+'></i>';
    var hx=w*(small?.61:.845),hy=hill(hx,w,h*.62,8,2.4),win=nm==='day'?'#dfe9df':'#ffd98c';
    var tr='';[.04,.075,.11,.47,.5,.67,.7,.725,.955,.985].forEach(function(q,j){if(small&&j%2)return;var x=w*q;tr+=tree(x.toFixed(1)*1,+hill(x,w,h*.62,8,2.4).toFixed(1)+3,(small?.62:.9)+(j%3)*.14,P.tree)});
    var svg='<svg class="lv-land" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
      '<path d="'+hillPath(w,h,h*.36,13,4.1)+'" fill="'+P.far+'" opacity=".75"/>'+
      '<rect x="0" y="'+h*.47+'" width="'+w+'" height="'+h*.4+'" fill="'+P.lake+'" opacity=".8"/>'+
      [0,1,2,3,4].map(function(j){return '<rect class="lv-glint" style="animation-delay:'+(-(t/1000)-j*1.3).toFixed(2)+'s" x="'+(w*(.28+j*.085)).toFixed(0)+'" y="'+(h*(.5+(j%3)*.03)).toFixed(1)+'" width="'+(small?20:46)+'" height="1.300" rx=".6" fill="#fff" opacity=".35"/>'}).join('')+
      '<g transform="translate('+w*(small?.42:.4)+' '+h*.52+')"><g class="lv-boat" style="animation-delay:'+lt+'"><path d="M-10 0h20l-4 5h-12z" fill="#a65f4d"/><path d="M0 -2v-17l10 15z" fill="#f2ecdd"/><path d="M-1.500 -2v-13l-7 11z" fill="#d9d2c0"/></g></g>'+
      '<path d="'+hillPath(w,h,h*.62,8,2.4)+'" fill="'+P.mid+'"/>'+tr+
      '<g transform="translate('+hx.toFixed(1)+' '+(hy+3).toFixed(1)+') scale('+(small?.8:1.1)+')"><rect x="-11" y="-13" width="22" height="13" fill="#d9cdb8"/><path d="M-14 -12L0 -24L14 -12z" fill="#8e4a42"/><rect x="5" y="-24" width="4" height="8" fill="#8e4a42"/><rect x="-7" y="-9" width="5" height="5" fill="'+win+'"/><rect x="2" y="-9" width="5" height="9" fill="#6b5145"/></g>'+
      '<path d="'+hillPath(w,h,nb,pf,.6)+'" fill="'+P.near+'"/>'+fl+'</svg>';
    var cloud=function(c){return '<svg class="lv-cloud '+c+'" style="animation-delay:'+lt+'" viewBox="0 0 90 30" aria-hidden="true"><path d="M12 28a10 10 0 010-20 16 16 0 0129-4 13 13 0 0121 4 10 10 0 0116 9 6 6 0 010 11z" fill="#f4eee0"/></svg>'};
    var bal=nm==='night'?'':'<svg class="lv-balloon" style="animation-delay:'+lt+'" viewBox="0 0 40 56" aria-hidden="true"><path d="M20 2c11 0 17 8 17 17 0 9-9 14-12 21H15C12 33 3 28 3 19 3 10 9 2 20 2z" fill="#c9705a"/><path d="M20 2c5 0 8 8 8 17s-3 14-5 21h-6c-2-7-5-12-5-21S15 2 20 2z" fill="#f0e2c4"/><path d="M20 2c2 0 3 8 3 17s-1 14-2 21h-2c-1-7-2-12-2-21S18 2 20 2z" fill="#6f9d94"/><path d="M15 40l1 6M25 40l-1 6" stroke="#cbbf9f" stroke-width="1"/><rect x="15" y="46" width="10" height="7" rx="1.500" fill="#8a6446"/></svg>';
    var fire='';if(nm==='night'||nm==='dusk')for(i=0;i<9;i++)fire+='<b style="left:'+(8+(i*41)%86)+'%;bottom:'+(8+(i*23)%46)+'px;animation-delay:'+(-(t/1000)-i*1.1).toFixed(2)+'s"></b>';
    return '<div class="lv-scene" data-lv="scene" data-sky="'+nm+'" role="img" aria-label="Your garden today: '+done+' of '+n+' in bloom" style="background:linear-gradient('+P.sky+')">'+
      '<div class="lv-stars">'+stars+'</div><div class="lv-orb'+(nm==='night'?' moon':'')+'" style="top:'+P.orbY+'%;--o:'+P.orb+'"></div>'+cloud('a')+cloud('b')+bal+svg+fire+'<div class="lv-scrim"></div></div>';
  }

  /* ===================== 3. tiles, ring and bar move from where they were ===================== */
  var fPrev={};
  function tween(el,key,prop,val){
    var o=fPrev[key];fPrev[key]={v:val,t:now(),from:o&&o.v!==val?o.v:(o&&now()-o.t<650?o.from:val)};
    var s=fPrev[key];if(o&&o.v===val)s.t=o.t;
    if(RM.matches||s.from===val||now()-s.t>650)return;
    el.style.transition='none';el.style.setProperty(prop,s.from);el.getBoundingClientRect();el.style.transition='';el.style.setProperty(prop,val);
  }
  var TINT={water:'#2f6a80',protein:'#7d4f42',cfa:'#54497d',study:'#6f5c2f',gym:'#7a4a3e',creatine:'#3f5f7a',mobility:'#3d6b55',wake:'#7a6335',bed:'#3c4676',alcohol:'#6b4263',clean:'#3f6a62',meal:'#6f5c2f'};
  function frac(i,d,tot,T,dd){
    if(i.done)return 1;if(i.skipped)return 0;
    var v=i.k==='water'?tot.water/T.waterMl:i.k==='protein'?tot.p/T.protein:i.k==='cfa'?(dd.cfaMin||0)/T.cfaMin:i.k==='study'?(dd.studyMin||0)/T.studyMin:0;
    return cl(v||0,0,.96);
  }
  function fillHtml(i,d,tot,T,dd){return '<i class="lv-fill" data-lvk="'+i.k+'" aria-hidden="true" style="--f:'+frac(i,d,tot,T,dd).toFixed(3)+';--c:'+(TINT[i.k]||'#3d6b55')+'"></i>'}
  function fills(){
    var d=state.date;
    document.querySelectorAll('.lv-fill').forEach(function(e){tween(e,d+'#t'+e.dataset.lvk,'--f',e.style.getPropertyValue('--f').trim())});
    document.querySelectorAll('.bn-ring .v').forEach(function(e,i){tween(e,d+'#r'+i,'stroke-dashoffset',e.getAttribute('stroke-dashoffset'))});
    var b=document.querySelector('.bn-cprog .bn-bar i');if(b)tween(b,d+'#bar','width',b.style.width);
  }

  /* ===================== 4. dust and petals ===================== */
  var D={cv:null,ps:[],last:0};
  function dustLoop(t){
    var dt=cl((t-D.last)/1000,0,.04);D.last=t;var c=D.cv.getContext('2d'),r=D.d;
    c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,innerWidth,innerHeight);
    D.ps=D.ps.filter(function(p){
      p.w-=dt;if(p.w>0){c.globalAlpha=p.o;c.fillStyle=p.c;c.fillRect(p.x,p.y,p.r,p.r);return true}
      p.l-=dt;if(p.l<=0)return false;p.vy+=p.g*dt;p.x+=(p.vx+Math.sin(t/130+p.s)*14)*dt;p.y+=p.vy*dt;
      c.globalAlpha=cl(p.l/p.m,0,1)*p.o;c.fillStyle=p.c;
      if(p.petal){c.save();c.translate(p.x,p.y);c.rotate(p.s+t/300);c.beginPath();c.ellipse(0,0,p.r*1.7,p.r,0,0,7);c.fill();c.restore()}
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
    for(yy=0;yy<h;yy+=2)for(x=0;x<w;x+=2)if(im[(yy*w+x)*4+3]>110)ps.push([x,yy]);
    var keep=Math.min(1,520/ps.length);
    spawn(ps.filter(function(){return Math.random()<keep}).map(function(q){var l=.45+Math.random()*.5;
      return {x:b.left+q[0],y:b.top+q[1],w:q[0]/w*.3,vx:22+Math.random()*46,vy:-12-Math.random()*26,g:-22,r:1+Math.random()*.9,l:l,m:l,o:.95,s:Math.random()*6,c:Math.random()<.25?'#c9dcc2':'#eeeae0'}}));
  }
  function petals(b){
    var ps=[],i;for(i=0;i<16;i++){var a=-Math.PI*(.1+.8*Math.random()),v=60+Math.random()*110,l=.6+Math.random()*.5;
      ps.push({petal:1,x:b.left+b.width/2,y:b.top+b.height/2,w:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:190,r:2+Math.random()*1.6,l:l,m:l,o:.95,s:Math.random()*6,c:PET[i%PET.length]})}
    spawn(ps);
  }
  document.addEventListener('click',function(ev){
    var t=ev.target.closest&&ev.target.closest('[data-act="tododone"],.bn-item[data-act="habit"]');if(!t||RM.matches)return;
    try{
      if(t.dataset.act==='habit'){if(!t.classList.contains('done')){var k=t.querySelector('.bn-tick');if(k)petals(k.getBoundingClientRect())}return}
      var x=(state.todos||[]).find(function(z){return z.id===t.dataset.id});if(!x||x.done)return;
      var row=t.closest('.li,.mx'),el=row&&(row.querySelector('.m b')||row.querySelector('b,span'));if(el)dissolve(el);
    }catch(e){}
  },true);

  function after(){try{water()}catch(e){}try{fills()}catch(e){}}
  if(typeof window.render==='function'&&!window.render.__lv){
    var r0=window.render;window.render=function(){var r=r0.apply(this,arguments);after();return r};window.render.__lv=1;window.render.__r4=1;
  }
  window.LIVING={water:waterHtml,scene:sceneHtml,fill:fillHtml,_w:W,_d:D};
})();
