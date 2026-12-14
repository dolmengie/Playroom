import {memo,useEffect,useRef,useState} from 'react';
import {audienceRows} from './HeroBlocking';
const random=(n:number)=>{const x=Math.sin(n*127.1+41.7)*43758.5453;return x-Math.floor(x);};
const coats=['#344966','#493a56','#45605c','#6a454c','#3c405b','#635443','#315365'];
const hairs=['#25242b','#382d2b','#3c3031','#1f242f','#514038'];
const skins=['#c6a48b','#ad8872','#d4b29a','#94735e'];
export const HeroAudience=memo(function HeroAudience(){
 const svg=useRef<SVGSVGElement>(null);
 const [size,setSize]=useState({w:0,h:0});
 useEffect(()=>{const parent=svg.current?.parentElement;if(!parent)return;const update=()=>{const w=parent.clientWidth,h=parent.clientHeight;setSize(old=>old.w===w&&old.h===h?old:{w,h});};update();const observer=new ResizeObserver(update);observer.observe(parent);return()=>observer.disconnect();},[]);
 const {w,h}=size,rows=w>0&&h>0?audienceRows(w,h):[];
 return <svg ref={svg} className="hero-audience" viewBox={'0 0 '+Math.max(1,w)+' '+Math.max(1,h)} aria-hidden="true">
 <defs>
  <linearGradient id="audience-rim" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ead2af" stopOpacity=".56"/><stop offset="1" stopColor="#63748b" stopOpacity=".06"/></linearGradient>
  <linearGradient id="audience-seat" x2="0" y2="1"><stop stopColor="#573b4d"/><stop offset="1" stopColor="#231d30"/></linearGradient>
  <g id="audience-back">
   <path d="M-1.08 1.60V.94Q-1.08 .54-.66 .36Q-.35 .22-.22 .21H.22Q.35 .22 .66 .36Q1.08 .54 1.08 .94V1.60Z" fill="var(--coat,#344966)" stroke="url(#audience-rim)" strokeWidth=".045" strokeLinejoin="round"/>
   <rect x="-.23" y="-.06" width=".46" height=".42" rx=".15" fill="var(--skin,#c6a48b)"/>
   <ellipse cx="-.62" cy="-.36" rx=".13" ry=".18" fill="var(--skin,#c6a48b)"/><ellipse cx=".62" cy="-.36" rx=".13" ry=".18" fill="var(--skin,#c6a48b)"/>
   <ellipse cx="0" cy="-.43" rx=".65" ry=".67" fill="var(--skin,#c6a48b)"/>
   <path d="M-.63-.39C-.73-.93-.44-1.15 0-1.15C.44-1.15 .73-.93 .63-.39Q.59-.08 .37.06Q0 .23-.37.06Q-.59-.08-.63-.39Z" fill="var(--hair,#25242b)" stroke="url(#audience-rim)" strokeWidth=".038"/>
   <path d="M-.44-.82Q-.15-1.08 .32-.92" fill="none" stroke="#eed3b4" strokeOpacity=".20" strokeWidth=".045" strokeLinecap="round"/>
   <path d="M-.68.47Q0 .82 .68.47" fill="none" stroke="#ecdec7" strokeOpacity=".16" strokeWidth=".045" strokeLinecap="round"/>
  </g>
  <g id="audience-seat-back"><rect x="-1.04" y="1.06" width="2.08" height=".86" rx=".27" fill="url(#audience-seat)" stroke="#936b77" strokeOpacity=".26" strokeWidth=".045"/></g>
  <g id="audience-hands"><path d="M-.76 .65Q-1.20 .02-1.02-.92M.76 .65Q1.20 .02 1.02-.92" fill="none" stroke="var(--coat,#344966)" strokeWidth=".30" strokeLinecap="round"/><ellipse cx="-1.02" cy="-1.02" rx=".15" ry=".19" fill="var(--skin,#c6a48b)"/><ellipse cx="1.02" cy="-1.02" rx=".15" ry=".19" fill="var(--skin,#c6a48b)"/></g>
 </defs>
 <g data-audience-camera="" transform="translate(0 0)">
 {rows.map((row,r)=><g key={r} data-audience-row={r} opacity={.68+r*.04}>{Array.from({length:row.count},(_,i)=>{
  const id=r*101+i,scale=row.scale*(.90+.21*random(id+7)),x=(i-.55+(r%2)*.38)*row.spacing+(random(id+11)-.5)*row.spacing*.12,y=row.y+(random(id+19)-.5)*row.scale*.13;
  const cheer=r>=2&&(id%3!==0);
  return <g key={i} data-audience-person="" transform={'translate('+x+' '+y+') scale('+scale+')'} style={{'--coat':coats[Math.floor(random(id+23)*coats.length)],'--hair':hairs[Math.floor(random(id+29)*hairs.length)],'--skin':skins[Math.floor(random(id+37)*skins.length)]} as React.CSSProperties}>
   <g className={cheer?'hero-audience-react hero-audience-react-'+(id%3):'hero-audience-calm'}><use href="#audience-back"/>{id%5===2&&<ellipse cx=".08" cy="-1.07" rx=".23" ry=".16" fill="var(--hair)" stroke="url(#audience-rim)" strokeWidth=".03"/>}{cheer&&<g className="hero-audience-hands" data-audience-hands=""><use href="#audience-hands"/></g>}</g><use href="#audience-seat-back"/>
  </g>;
 })}</g>)}
 </g>
 </svg>;
});
