import {useEffect,useId,useRef} from 'react';
import {crownAt,ease,propAt,GAME_COUNT,BURST_AT,burstAt,EFFORT_START} from './HeroBlocking';

const rand=(i:number)=>{const n=Math.sin(i*127.1+71.3)*43758.5453;return n-Math.floor(n);};
const dust=Array.from({length:24},(_,i)=>({x:rand(i+2),y:rand(i+114),z:.2+rand(i+211)*.8,p:rand(i+310)*Math.PI*2}));

// SVG paint is bounded to the individual objects. No full-viewport transparent canvas clear.
export function HeroAtmosphere({getTime}:{getTime:()=>number}){
 const uid=useId().replace(/:/g,'_'),ref=useRef<SVGSVGElement>(null),core=useRef<SVGGElement>(null),rays=useRef<SVGGElement>(null),spark=useRef<SVGGElement>(null),fusion=useRef<SVGGElement>(null),title=useRef<SVGGElement>(null);
 useEffect(()=>{
  const svg=ref.current,root=svg?.parentElement;if(!svg||!root)return;
  let w=root.clientWidth,h=root.clientHeight,raf=0,visible=false;
  const measure=()=>{w=root.clientWidth;h=root.clientHeight;svg.setAttribute('viewBox','0 0 '+Math.max(1,w)+' '+Math.max(1,h));};
  measure();const ro=new ResizeObserver(measure);ro.observe(root);
  const paths=rays.current?.querySelectorAll('path'),dots=spark.current?.querySelectorAll('circle');
  const render=()=>{
   const t=getTime();if(t<EFFORT_START||t>=21.35){if(visible){svg.style.visibility='hidden';visible=false;}raf=requestAnimationFrame(render);return;}
   if(!visible){svg.style.visibility='visible';visible=true;}
   const u=Math.min(w,h),p=crownAt(t,w,h),x=p.coreX,y=p.coreY;
   const focus=ease((t-EFFORT_START)/.45)*(1-ease((t-BURST_AT)/.18)),gather=ease((t-17.1)/1.8)*(1-ease((t-BURST_AT)/.18)),r=u*(.018+.055*gather);
   core.current?.setAttribute('transform','translate('+x+' '+y+') scale('+Math.max(.001,r)+')');core.current?.setAttribute('opacity',String(focus));
   paths?.forEach((path,i)=>{const q=propAt(t,i,w,h),dx=x-q.x,dy=y-q.y;path.setAttribute('d','M'+q.x+' '+q.y+' Q'+(q.x+dx*.48-dy*.12)+' '+(q.y+dy*.48+dx*.12)+' '+x+' '+y);path.setAttribute('opacity',String(focus*ease((t-17.1)/1.1)*.48*q.opacity));path.setAttribute('stroke-width',String(Math.max(1,u*.003)));});
   spark.current?.setAttribute('opacity',String(gather*.65));
   dots?.forEach((dot,i)=>{const q=dust[i],px=(q.x*w+Math.sin(t*.24+q.p)*u*.08+w)%w,py=(q.y*h-t*(3+q.z*8)+h*2)%Math.max(1,h);dot.setAttribute('cx',String(px));dot.setAttribute('cy',String(py));dot.setAttribute('r',String(u*(.0014+.003*q.z)));});
   const burst=burstAt(t),radius=Math.hypot(w,h)*(.03+.7*burst.ring);
   fusion.current?.setAttribute('transform','translate('+x+' '+y+') scale('+Math.max(1,radius)+')');fusion.current?.setAttribute('opacity',String(burst.afterglow*.48));
   const age=t-20.2,hit=age>=0&&age<1.1?ease(age/1.1):1;
   title.current?.setAttribute('transform','translate('+w*.5+' '+h*.5+') scale('+Math.max(1,u*(.04+hit*1.36))+')');title.current?.setAttribute('opacity',String(age>=0&&age<1.1?(1-hit)*.48:0));
   raf=requestAnimationFrame(render);
  };
  raf=requestAnimationFrame(render);return()=>{cancelAnimationFrame(raf);ro.disconnect();};
 },[getTime]);
 return <svg ref={ref} className="hero-atmosphere" viewBox="0 0 1 1" style={{visibility:'hidden'}} aria-hidden="true">
  <defs><radialGradient id={uid+'core'}><stop stopColor="#fff9e4"/><stop offset=".22" stopColor="#ffdc94" stopOpacity=".75"/><stop offset="1" stopColor="#ffca76" stopOpacity="0"/></radialGradient></defs>
  <g ref={rays} fill="none" stroke="#ffe1a1" strokeLinecap="round">{Array.from({length:GAME_COUNT},(_,i)=><path key={i} opacity="0"/>)}</g>
  <g ref={core} opacity="0"><circle r="3.4" fill={'url(#'+uid+'core)'}/><ellipse rx="1.6" ry=".72" fill="none" stroke="#ffe0a1" strokeWidth=".09"/><circle r=".36" fill="#fff9e5"/></g>
  <g ref={spark} opacity="0" fill="#ffd796">{dust.map((q,i)=><circle key={i} opacity={.35+q.z*.4}/>)}</g>
  <g ref={fusion} opacity="0" fill="none" stroke="#ffe5b4"><circle r="1" strokeWidth=".012"/><circle r=".86" strokeWidth=".006" opacity=".55"/></g>
  <g ref={title} opacity="0" fill="none" stroke="#ffdf9a"><ellipse rx="1" ry=".67" strokeWidth=".008"/><ellipse rx=".86" ry=".58" strokeWidth=".004" opacity=".5"/></g>
 </svg>;
}
