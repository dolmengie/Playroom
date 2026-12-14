import {useEffect,useId,useRef} from 'react';
import {crownAt,ease,propAt,GAME_COUNT,BURST_AT,burstAt,EFFORT_START,cameraAt,electricAt,orbitRingAt,overheadLineAlpha,titleLightAt,electricGeometry,ELECTRIC_ARC_COUNT} from './HeroBlocking';

const rand=(i:number)=>{const n=Math.sin(i*127.1+71.3)*43758.5453;return n-Math.floor(n);};
const electricShapes=Array.from({length:ELECTRIC_ARC_COUNT},(_,i)=>electricGeometry(i));
const dust=Array.from({length:48},(_,i)=>({x:rand(i+2),y:rand(i+114),z:.2+rand(i+211)*.8,p:rand(i+310)*Math.PI*2}));

// SVG paint is bounded to the individual objects. No full-viewport transparent canvas clear.
export type AtmosphereFrame=(t:number,w:number,h:number,ring:ReturnType<typeof orbitRingAt>)=>void;
export function HeroAtmosphere({registerFrame}:{registerFrame:(paint:AtmosphereFrame)=>()=>void}){
 const uid=useId().replace(/:/g,'_'),ref=useRef<SVGSVGElement>(null),core=useRef<SVGGElement>(null),rays=useRef<SVGGElement>(null),spark=useRef<SVGGElement>(null),stream=useRef<SVGGElement>(null),electric=useRef<SVGGElement>(null),fusion=useRef<SVGGElement>(null),title=useRef<SVGGElement>(null);
 useEffect(()=>{
  const svg=ref.current;if(!svg)return;
  let visible=false,lastT=-1,lastW=-1,lastH=-1,lastDustU=-1;
  const paths=rays.current?.querySelectorAll('path'),dots=spark.current?.querySelectorAll('circle'),arcs=Array.from(electric.current?.querySelectorAll<SVGGElement>('[data-electric-arc]')??[]).map(node=>({node,light:node.querySelector('[data-electric-light]')}));
  const render:AtmosphereFrame=(t,w,h,ring)=>{
   if(w<2||h<2)return;if(t===lastT&&w===lastW&&h===lastH)return;if(w!==lastW||h!==lastH)svg.setAttribute('viewBox','0 0 '+w+' '+h);lastT=t;lastW=w;lastH=h;if(t<EFFORT_START||t>=21.35){if(visible){svg.style.visibility='hidden';visible=false;}return;}
   if(!visible){svg.style.visibility='visible';visible=true;}
   const u=Math.min(w,h),p=crownAt(t,w,h,false),x=p.coreX,y=p.coreY;
   const focus=ease((t-EFFORT_START)/.45)*(1-ease((t-BURST_AT)/.18)),gather=ease((t-17.1)/1.8)*(1-ease((t-BURST_AT)/.18)),r=u*(.018+.055*gather);
   core.current?.setAttribute('transform','translate('+x+' '+y+') scale('+Math.max(.001,r)+')');core.current?.setAttribute('opacity',String(focus));
   paths?.forEach((path,i)=>{if(t<=16.9||t>=BURST_AT){if(path.getAttribute('opacity')!=='0')path.setAttribute('opacity','0');return;}const q=propAt(t,i,w,h),dx=x-q.x,dy=y-q.y,c1={x:q.x+dx*.30-dy*.16,y:q.y+dy*.30+dx*.16},c2={x:x-dx*.20-dy*.06,y:y-dy*.20+dx*.06},width=Math.max(1,u*.0032),alpha=focus*ease((t-16.9)/1.1)*.55*q.opacity*ease(Math.hypot(dx,dy)/Math.max(1,u*.12));path.setAttribute('d','M'+q.x+' '+q.y+' C'+c1.x+' '+c1.y+' '+c2.x+' '+c2.y+' '+x+' '+y);path.setAttribute('opacity',String(overheadLineAlpha(alpha,ring,[q,c1,c2,{x,y}],width)));path.setAttribute('stroke-width',String(width));});
   stream.current?.setAttribute('transform','translate('+x+' '+y+') rotate('+(t*11)+') scale('+Math.max(1,u*(.20+.15*gather))+')');stream.current?.setAttribute('opacity',String(gather*.68));
   spark.current?.setAttribute('opacity',String(gather*.85));
   if(gather>0)dots?.forEach((dot,i)=>{const q=dust[i],px=(q.x*w+Math.sin(t*.24+q.p)*u*.08+w)%w,py=(q.y*h-t*(3+q.z*8)+h*2)%Math.max(1,h);dot.setAttribute('cx',String(px));dot.setAttribute('cy',String(py));if(lastDustU!==u)dot.setAttribute('r',String(u*(.0018+.0035*q.z)));const edge=ease(Math.min(py,h-py)/Math.max(1,u*.09));dot.setAttribute('opacity',String((.35+q.z*.4)*edge));});if(gather>0)lastDustU=u;
   const actor=cameraAt(t,w,h);electric.current?.setAttribute('transform','translate('+actor.x+' '+actor.centerY+') scale('+actor.height+')');const discharges=electricAt(t);discharges.forEach((arc,i)=>{const item=arcs[i];if(!item)return;const alpha=arc.opacity.toFixed(4),light=arc.opacity>0?Math.min(1,arc.light/arc.opacity*(i>=electricShapes.length/3?.66:1)).toFixed(4):'0.0000';if(item.node.getAttribute('opacity')!==alpha)item.node.setAttribute('opacity',alpha);if(item.light?.getAttribute('opacity')!==light)item.light?.setAttribute('opacity',light);});svg.dataset.electricActive=String(discharges.filter(arc=>arc.opacity>.01).length);
   const burst=burstAt(t),radius=Math.hypot(w,h)*(.03+.7*burst.ring);
   fusion.current?.setAttribute('transform','translate('+x+' '+y+') scale('+Math.max(1,radius)+')');fusion.current?.setAttribute('opacity',String(burst.afterglow*.82));
   const light=titleLightAt(t);
   if(light.ringAlpha>0)title.current?.setAttribute('transform','translate('+w*.5+' '+h*.5+') scale('+Math.max(1,u*(.04+light.ringProgress*1.36))+')');title.current?.setAttribute('opacity',String(light.ringAlpha));
  };
  return registerFrame(render);
 },[registerFrame]);
 return <svg ref={ref} className="hero-atmosphere" viewBox="0 0 1 1" style={{visibility:'hidden'}} aria-hidden="true">
  <defs><radialGradient id={uid+'core'}><stop stopColor="#fff9e4"/><stop offset=".22" stopColor="#ffdc94" stopOpacity=".75"/><stop offset="1" stopColor="#ffca76" stopOpacity="0"/></radialGradient><radialGradient id={uid+'electric-light'}><stop stopColor="#f3ffff" stopOpacity=".50"/><stop offset=".24" stopColor="#b5eaff" stopOpacity=".30"/><stop offset=".58" stopColor="#69baff" stopOpacity=".12"/><stop offset="1" stopColor="#59baff" stopOpacity="0"/></radialGradient></defs>
  <g ref={rays} fill="none" stroke="#ffe8b6" strokeLinecap="round">{Array.from({length:GAME_COUNT},(_,i)=><path key={i} opacity="0"/>)}</g>
  <g ref={core} opacity="0"><circle r="4.1" fill={'url(#'+uid+'core)'}/><ellipse rx="1.6" ry=".72" fill="none" stroke="#ffe0a1" strokeWidth=".09"/><circle r=".36" fill="#fff9e5"/></g>
  <g ref={stream} opacity="0" fill="none" stroke="#ffd589" strokeWidth=".009" strokeLinecap="round">{Array.from({length:24},(_,i)=>{const angle=i*Math.PI*2/24,r=.72+rand(i+640)*.82,dx=Math.cos(angle),dy=Math.sin(angle);return <path key={i} opacity={.30+rand(i+730)*.54} d={'M'+(dx*r)+' '+(dy*r*.78)+' Q'+(dx*(r-.09)-dy*.07)+' '+((dy*(r-.09)+dx*.07)*.78)+' '+(dx*(r-.19))+' '+(dy*(r-.19)*.78)}/>;})}</g>
  <g ref={spark} opacity="0" fill="#ffd796">{dust.map((q,i)=><circle key={i} opacity={.35+q.z*.4}/>)}</g>
  <g ref={electric} data-electric-aura="" fill="none" strokeLinecap="round" strokeLinejoin="round">{electricShapes.map(shape=><g key={shape.id} data-electric-arc="" opacity="0"><ellipse data-electric-light="" cx={shape.x} cy={shape.y} rx={.15+shape.reach*.24} ry=".16" fill={'url(#'+uid+'electric-light)'} stroke="none" opacity="0"/><path d={shape.main} stroke="#459bff" strokeWidth={shape.width*5.5} opacity=".15"/><path d={shape.main} stroke="#75d7ff" strokeWidth={shape.width*2.3} opacity=".68"/><path d={shape.main} stroke="#f3ffff" strokeWidth={shape.width}/><path d={shape.branches} stroke="#72ceff" strokeWidth={shape.width*2} opacity=".38"/><path d={shape.branches} stroke="#dcfaff" strokeWidth={shape.width*.56} opacity=".84"/></g>)}</g>
  <g ref={fusion} opacity="0"><circle r="1.15" fill={'url(#'+uid+'core)'} opacity=".38"/><g fill="none" stroke="#ffe5b4"><circle r="1" strokeWidth=".014"/><circle r=".86" strokeWidth=".008" opacity=".68"/>{Array.from({length:28},(_,i)=>{const k=i*2*Math.PI/28,dx=Math.cos(k),dy=Math.sin(k);return <path key={i} d={'M'+(dx*.68)+' '+(dy*.68)+' L'+(dx*1.12)+' '+(dy*1.12)} strokeWidth=".006" strokeLinecap="round" opacity={.45+rand(i+810)*.5}/>;})}</g></g>
  <g ref={title} opacity="0" fill="none" stroke="#ffdf9a"><ellipse rx="1" ry=".67" strokeWidth=".008"/><ellipse rx=".86" ry=".58" strokeWidth=".004" opacity=".5"/></g>
 </svg>;
}
