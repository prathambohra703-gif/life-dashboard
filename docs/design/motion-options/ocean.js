{ /* Ocean: the screen is the glass. Level = water drunk; unfinished habits hang in the deep, finished ones rise and float. */
const FR=`uniform vec2 R;uniform float T,L,D;uniform sampler2D S;
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float wave(float x){return (texture2D(S,vec2(x,.5)).r+texture2D(S,vec2(x,.5)).g/255.-.502)*120.*D;}
float amb(float x,float k){return (sin(x*.011/D+T*1.1*k)+.6*sin(x*.023/D-T*.8+k*3.))*3.2*D;}
float caus(vec2 p){float c=0.;vec2 i=p;for(int n=0;n<4;n++){float t=T*.55*(1.-(3./float(n+2)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
void main(){vec2 f=gl_FragCoord.xy;float x=f.x/R.x,y=f.y;
 float s=L*R.y+wave(x)+amb(f.x,1.),b=L*R.y+wave(x)*.55+amb(f.x+300.,-.7)+9.*D;
 vec3 sky=mix(vec3(.075,.13,.16),vec3(.028,.052,.075),clamp((y-s)/(R.y*.6),0.,1.));
 float sun=length((f-vec2(R.x*.76,R.y*.93))/R.y);sky+=vec3(.42,.34,.22)*exp(-sun*5.5)*.6;
 vec3 c=sky;
 if(y<b&&y>=s)c=mix(sky,vec3(.33,.62,.68),.55);
 if(y<s){float d=(s-y)/D,dp=clamp(d/620.,0.,1.);vec2 q=f/D;q.x+=wave(x)*.3/D;
  c=mix(vec3(.17,.55,.62),vec3(.035,.22,.32),smoothstep(0.,.45,dp));c=mix(c,vec3(.015,.075,.14),smoothstep(.35,1.,dp));
  float a=q.x*.9+d*.42;float sh=sin(a*.021+T*.22)*.5+sin(a*.047-T*.31)*.3+sin(a*.011+T*.12)*.5;c+=vec3(.30,.52,.50)*pow(max(sh,0.),2.)*.34*exp(-dp*2.6);
  float k=caus(mod(vec2(q.x*.021+d*.006,d*.03+T*.04),6.2831)-250.);c+=vec3(.55,.8,.75)*k*.26*exp(-dp*3.4);
  for(int n=0;n<3;n++){float z=float(n)+1.;vec2 g=q/(26.*z)+vec2(z*7.,-T*(.16+.07*z));vec2 id=floor(g);float r=h1(id+z);vec2 o=fract(g)-vec2(.5+.3*sin(T*.7+r*40.),.5);float l=length(o),rad=.05+.07*r;c+=step(.86,r)*vec3(.6,.85,.9)*(smoothstep(rad,rad-.035,l)*.10+smoothstep(.03,0.,abs(l-rad))*.28)*(1.-dp*.6);}
  c+=vec3(.75,.95,.92)*exp(-d*.30)*.6+vec3(.16,.42,.42)*exp(-d*.035)*.2;}
 c+=vec3(.9,1.,.98)*smoothstep(2.2*D,0.,abs(y-s))*.55;
 c+=(h1(f+T)-.5)*.018;gl_FragColor=vec4(c,1.);}`;
const cv=$('#sea'),dpr=Math.min(devicePixelRatio||1,1.5),sh=shader(cv,FR,dpr),surf=new Surface(96),lev=new Spring(.4,16,5.2),px=new Uint8Array(96*4);let tex;
if(sh){const gl=sh.gl;tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}
const box=$('#orbs'),O=DAY.habits.map((h,i)=>{const b=document.createElement('button');b.style.setProperty('--c',h.c);b.innerHTML=h.n+'<small>'+h.s+'</small>';b.setAttribute('aria-pressed',h.on);box.append(b);b.onclick=()=>toggle(h.k);b.onpointerdown=()=>{o.sq.v-=5};const o={h,b,i,x:0,y:0,vx:0,vy:0,sq:new Spring(1,260,13)};return o});
const lvl=()=>mix(.44,.80,frac());let W=1,H=1,placed=false,drip=0;
const home=(o)=>{const n=O.length,c=Math.min(W,560),x0=(W-c)/2;return[x0+c*[.19,.5,.81,.32,.68][o.i],H-[262,226,262,350,350][o.i]]};
subs.push(w=>{lev.to=lvl();O.forEach(o=>{o.b.classList.toggle('on',o.h.on);o.b.setAttribute('aria-pressed',o.h.on)});
 if(!w)return;if(w.water){drip=w.water>0?.9:0;if(w.water<0)surf.poke(.5,-160,.3)}if(w.habit){const o=O.find(o=>o.h.k===w.habit);o.vy=w.on?-520:380;o.sq.v+=6;surf.poke(o.x/W,w.on?90:-240,.07)}});
let lp=null;cv.addEventListener('pointerdown',e=>{lp=[e.clientX,e.clientY];surf.poke(e.clientX/W,-320,.05)});
addEventListener('pointermove',e=>{if(current!=='ocean'||(!lp&&e.pointerType==='touch'))return;const p=lp||[e.clientX-e.movementX,e.clientY-e.movementY],dx=e.clientX-p[0],dy=e.clientY-p[1];if(lp)lp=[e.clientX,e.clientY];const near=Math.exp(-Math.abs(e.clientY-(H-lev.x*H))/160);surf.poke(e.clientX/W,clamp(-dy*9+Math.abs(dx)*3,-190,190)*near,.05);
 O.forEach(o=>{const d=Math.hypot(o.x-e.clientX,o.y-e.clientY);if(d<130){o.vx+=dx*5*(1-d/130);o.vy+=dy*5*(1-d/130)}})});
addEventListener('pointerup',()=>lp=null);addEventListener('pointercancel',()=>lp=null);
const task=$('[data-task]');let ti=0;const setTask=()=>{task.hidden=ti>=DAY.todos.length;$('span',task).textContent=DAY.todos[ti]||''};setTask();
task.onclick=()=>{dust($('span',task));ti++;const a=task.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});setTimeout(()=>{a.cancel();setTask();if(!task.hidden)task.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.9,.25,1)'})},900)};
OPT.ocean={lighter(){if(sh&&sh.scale>.7)sh.scale*=.8},open(){W=innerWidth;H=innerHeight;lev.to=lvl()},frame(dt,t){W=cv.clientWidth;H=cv.clientHeight;const v0=lev.x;lev.step(dt);
 if(drip>0){drip-=dt;surf.poke(.5+Math.sin(t*5)*.05,-3000*dt*(.5+Math.random()),.05)}surf.step(dt,3600,.9);
 const sy=x=>H-(lev.x*H+surf.at(x/W)+(Math.sin(x*.011+t*1.1)+.6*Math.sin(x*.023-t*.8+3))*3.2);
 if(!placed){O.forEach(o=>{const h=home(o);o.x=h[0];o.y=o.h.on?sy(h[0]):h[1]});placed=true}
 O.forEach(o=>{const h=home(o),fl=o.h.on,ty=fl?sy(o.x)+6:Math.max(h[1]+Math.sin(t*.8+o.i*2)*7,sy(o.x)+70);o.vx+=((h[0]-o.x)*(fl?5:9)-o.vx*2.4)*dt;o.vy+=((ty-o.y)*(fl?34:16)-o.vy*(fl?3.6:4))*dt;
  O.forEach(p=>{if(p===o)return;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)||1;if(d<102){const k=(102-d)*46*dt;o.vx+=dx/d*k;o.vy+=dy/d*k}});
  o.vx=clamp(o.vx,-900,900);o.vy=clamp(o.vy,-900,900);const was=o.y-sy(o.x);o.x=clamp(o.x+o.vx*dt,52,W-52);o.y+=o.vy*dt;const is=o.y-sy(o.x);if(was*is<0)surf.poke(o.x/W,clamp(-o.vy*.5,-260,260),.06);
  const s=o.sq.step(dt),st=clamp(o.vy/1800,-.16,.16),til=fl?clamp((sy(o.x+30)-sy(o.x-30))*.9,-18,18):Math.sin(t*.6+o.i)*3;o.b.style.transform=`translate(${o.x-48}px,${o.y-48}px) rotate(${til}deg) scale(${s*(1-Math.abs(st)*.6)},${s*(1+Math.abs(st))})`});
 if(sh){const gl=sh.gl;for(let i=0;i<96;i++){const q=clamp((surf.h[i]/120+.502),0,1)*255,a=Math.floor(q);px[i*4]=a;px[i*4+1]=Math.floor((q-a)*255);px[i*4+3]=255}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,96,1,0,gl.RGBA,gl.UNSIGNED_BYTE,px);sh.set('T',t%600);sh.set('L',lev.x);sh.set('D',sh.scale);sh.draw()}
}};}
