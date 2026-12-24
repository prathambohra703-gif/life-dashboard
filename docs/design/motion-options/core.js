/* shared day, springs, dust and the switcher. Sample data; nothing is saved. */
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const DAY={water:1000,habits:[{k:'creatine',n:'Creatine',s:'5 g',c:'#8ec5e8',on:false},{k:'gym',n:'Gym',s:'Legs',c:'#f0a184',on:false},{k:'mobility',n:'Mobility',s:'10 min',c:'#9fd3a4',on:true},{k:'protein',n:'Protein',s:'150 g',c:'#f1cd7e',on:false},{k:'cfa',n:'CFA',s:'60 min',c:'#c3aaf0',on:false}],todos:['Send the memo','Book train tickets','Read chapter four']};
const OPT={},subs=[];let current='ocean';
const frac=()=>clamp(DAY.water/3000,0,1);
function sync(why){$$('[data-w]').forEach(e=>e.textContent=(DAY.water/1000).toFixed(2).replace(/0$/,'').replace(/\.0$/,''));$$('[data-n]').forEach(e=>e.textContent=DAY.habits.filter(h=>h.on).length);subs.forEach(f=>f(why))}
function toggle(k){const h=DAY.habits.find(h=>h.k===k);h.on=!h.on;sync({habit:k,on:h.on})}
/* a value on a damped spring */
class Spring{constructor(v,k=120,d=14){this.x=this.to=v;this.v=0;this.k=k;this.d=d}step(dt){if(RM){this.x=this.to;this.v=0;return this.x}for(let i=0;i<4;i++){const h=dt/4;this.v+=((this.to-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
/* a row of water columns */
class Surface{constructor(n=64){this.n=n;this.h=new Float32Array(n);this.v=new Float32Array(n);this.a=0}
 poke(u,p,w=.05){for(let i=0;i<this.n;i++){const d=(i/(this.n-1)-u)/w;this.v[i]+=p*Math.exp(-d*d)}}
 at(u){u=clamp(u,0,1)*(this.n-1);const i=u|0,f=u-i;return mix(this.h[i],this.h[Math.min(this.n-1,i+1)],f)}
 step(dt,c=4200,damp=1.1){this.a=Math.min(this.a+dt,.05);const q=1/240,{h,v,n}=this;while(this.a>=q){this.a-=q;let m=0;for(let i=0;i<n;i++)v[i]=(v[i]+((h[i?i-1:0]+h[i<n-1?i+1:i]-2*h[i])*c-h[i]*9)*q)*(1-damp*q);for(let i=0;i<n;i++){h[i]+=v[i]*q;m+=h[i]}m/=n;for(let i=0;i<n;i++)h[i]=clamp(h[i]-m,-46,46)}}}
function shader(cv,frag,scale=1){const gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl)return null;
 const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
 gl.attachShader(p,mk(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,'precision highp float;'+frag));gl.linkProgram(p);gl.useProgram(p);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 const u={};return{gl,scale,set(n,...v){const q=u[n]??=gl.getUniformLocation(p,n);gl['uniform'+v.length+'f'](q,...v)},draw(){const w=Math.round(cv.clientWidth*this.scale),h=Math.round(cv.clientHeight*this.scale);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);this.set('R',w,h);gl.drawArrays(gl.TRIANGLES,0,3)}}}
/* words turn to dust */
const DU={c:$('#dust'),p:[],t:0};
function dustRun(t){const g=DU.c.getContext('2d'),dt=Math.min(.03,(t-DU.t)/1000);DU.t=t;g.clearRect(0,0,DU.c.width,DU.c.height);
 DU.p=DU.p.filter(p=>{if((p.w-=dt)<0){p.l-=dt;const n=Math.sin(p.y*.02+t*.0016)*40+Math.cos(p.x*.017-t*.0011)*40;p.vx+=(46+n-p.vx)*dt*2.4;p.vy+=(-34+n*.6-p.vy)*dt*2.4;p.x+=p.vx*dt;p.y+=p.vy*dt}g.globalAlpha=clamp(p.l/p.m,0,1);g.fillStyle=p.c;const r=p.r*(.4+.6*clamp(p.l/p.m,0,1));g.beginPath();g.arc(p.x*DU.d,p.y*DU.d,r*DU.d,0,7);g.fill();return p.l>0});
 if(DU.p.length)requestAnimationFrame(dustRun);else g.clearRect(0,0,DU.c.width,DU.c.height)}
function dust(el,col='#f1ede3'){if(RM)return;const b=el.getBoundingClientRect(),s=getComputedStyle(el),o=document.createElement('canvas'),w=o.width=Math.ceil(b.width)*2,h=o.height=Math.ceil(b.height)*2;if(!w||!h)return;const g=o.getContext('2d');g.scale(2,2);g.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;g.textBaseline='middle';g.fillText(el.textContent,0,b.height/2);const d=g.getImageData(0,0,w,h).data,ps=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>120)ps.push([x/2,y/2]);const keep=Math.min(1,1500/ps.length),idle=!DU.p.length;
 ps.forEach(([x,y])=>{if(Math.random()>keep)return;const l=.7+Math.random()*.9;DU.p.push({x:b.left+x,y:b.top+y,w:x/b.width*.5+Math.random()*.1,vx:0,vy:0,l,m:l,r:.55+Math.random()*.6,c:Math.random()<.2?'#ffd9a8':col})});
 DU.d=Math.min(devicePixelRatio||1,2);DU.c.width=innerWidth*DU.d;DU.c.height=innerHeight*DU.d;if(idle){DU.t=performance.now();requestAnimationFrame(dustRun)}}
let hintT;function hint(s){const h=$('#hint');h.textContent=s;h.classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>h.classList.remove('on'),4200)}
const HINT={ocean:'Tap a bubble to finish it. Drag through the water.',shelf:'Tap any object. Drag to look around.',glass:'Slide a habit across. Tap the water card to open it.'};
function go(k){current=k;$$('.stage').forEach(s=>s.hidden=s.id!==k);$$('nav [data-go]').forEach(b=>{const on=b.dataset.go===k;b.setAttribute('aria-pressed',on);if(on){const p=$('#pill');p.style.width=b.offsetWidth+'px';p.style.transform=`translateX(${b.offsetLeft}px)`}});
 if(!RM)$('#'+k).animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.9,.25,1)'});OPT[k]?.open?.();hint(HINT[k])}
/* if this device cannot keep up, draw fewer pixels instead of dropping frames */
let slow=0,seen=0;function pace(ms){if(ms>120)return;seen++;if(ms>21)slow++;if(seen>=50){if(slow>25)OPT[current]?.lighter?.();seen=slow=0}}
let last=performance.now();function tick(t){pace(t-last);const dt=clamp((t-last)/1000,.001,.034);last=t;if(!document.hidden)OPT[current]?.frame?.(dt,t/1000);requestAnimationFrame(tick)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]'),g=e.target.closest('[data-go]');if(g)go(g.dataset.go);if(b){const o=DAY.water;DAY.water=clamp(o+ +b.dataset.add,0,3000);if(DAY.water!==o)sync({water:DAY.water-o})}});
addEventListener('resize',()=>{const b=$('nav [aria-pressed=true]'),p=$('#pill');p.style.width=b.offsetWidth+'px';p.style.transform=`translateX(${b.offsetLeft}px)`});
addEventListener("load",()=>{sync();const k=location.hash.slice(1);go(HINT[k]?k:'ocean');requestAnimationFrame(tick)});
