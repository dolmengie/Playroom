import {useEffect,useRef} from 'react';
import {crownAt,ease} from './HeroBlocking';
const rand=(i:number)=>{const n=Math.sin(i*127.1+71.3)*43758.5453;return n-Math.floor(n);};
const dust=Array.from({length:82},(_,i)=>({x:rand(i+2),y:rand(i+114),z:.2+rand(i+211)*.8,p:rand(i+310)*Math.PI*2}));
export function HeroAtmosphere({getTime}:{getTime:()=>number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const canvas=ref.current,root=canvas?.parentElement,ctx=canvas?.getContext('2d');if(!canvas||!root||!ctx)return;let w=1,h=1,d=1,raf=0;
 const resize=()=>{w=Math.max(1,root.clientWidth);h=Math.max(1,root.clientHeight);d=Math.min(1.35,devicePixelRatio||1,Math.sqrt(900000/(w*h)));canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);};resize();const ro=new ResizeObserver(resize);ro.observe(root);
 const render=()=>{const t=getTime(),u=Math.min(w,h),c=crownAt(t,w,h),cx=c.coreX,cy=c.coreY;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='screen';
 const active=ease((t-6.4)/1.2)*(1-ease((t-20.2)/.5)),burst=ease((t-14.2)/.35)*(1-ease((t-15.9)/.5));
 function glow(x:number,y:number,r:number,opacity:number,color:string){if(opacity<.005)return;const g=ctx!.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+opacity+')');g.addColorStop(.26,'rgba('+color+','+opacity*.3+')');g.addColorStop(1,'rgba('+color+',0)');ctx!.fillStyle=g;ctx!.fillRect(x-r,y-r,r*2,r*2);}
 glow(w*.5,h*.32,u*.62,.15,'89,144,226');glow(cx,cy,u*.48,active*(.13+.18*burst),'255,188,87');
 for(const p of dust){const x=(p.x*w+Math.sin(t*.24+p.p)*u*.08+w)%w,y=(p.y*h-t*(3+p.z*8)+h*2)%h,r=u*(.0014+.004*p.z);ctx.fillStyle='rgba(255,215,150,'+(.12+p.z*.32)+')';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 if(active>.01){for(let j=0;j<36;j++){const a=j*2.39996+t*.10,k=(rand(j+900)+t*.20)%1,rr=u*(.16+k*.55),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.78;ctx.strokeStyle='rgba(255,222,157,'+(active*(.08+.34*burst)*(1-k))+')';ctx.lineWidth=Math.max(1,u*.003*(1-k));ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*u*.07,y+Math.sin(a)*u*.05);ctx.stroke();}}
 const hit=t-20.2;if(hit>=0&&hit<1.1){const f=ease(hit/1.1),rr=u*(.04+f*1.36);for(let j=0;j<3;j++){ctx.strokeStyle='rgba(255,222,154,'+((1-f)*(.82-j*.16))+')';ctx.lineWidth=u*(.012-j*.003)*(1-f)+1;ctx.beginPath();ctx.ellipse(w*.5,h*.5,Math.max(1,rr-j*u*.04),Math.max(1,rr*.67-j*u*.025),0,0,Math.PI*2);ctx.stroke();}for(let j=0;j<64;j++){const a=j*2.39996,rr=u*(.05+f*(.38+rand(j+500)*.9));ctx.strokeStyle='rgba(255,211,128,'+((1-f)*.8)+')';ctx.lineWidth=1+rand(j+521)*2;ctx.beginPath();ctx.moveTo(w*.5+Math.cos(a)*rr,h*.5+Math.sin(a)*rr*.75);ctx.lineTo(w*.5+Math.cos(a)*(rr-u*.035),h*.5+Math.sin(a)*(rr-u*.035)*.75);ctx.stroke();}}
 ctx.globalCompositeOperation='source-over';raf=requestAnimationFrame(render);};raf=requestAnimationFrame(render);return()=>{cancelAnimationFrame(raf);ro.disconnect();};
 },[getTime]);
 return <canvas ref={ref} className="hero-atmosphere" aria-hidden="true"/>;
}
