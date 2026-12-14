import {useEffect,useRef,useState} from 'react';
import {audienceRows} from './HeroBlocking';

const random=(n:number)=>{const x=Math.sin(n*127.1+41.7)*43758.5453;return x-Math.floor(x);};
const hair=[
 'M-.61 -.28Q-.70 -.73-.43 -1.01Q-.05 -1.24 .38 -1.03Q.69 -.79 .59 -.25L.47 .10Q0 .37-.47 .10Z',
 'M-.64 -.29Q-.77 -.86-.36 -1.12Q.18 -1.35 .55 -.90L.64 -.37 .49 .19Q0 .31-.49 .19Z',
 'M-.65 -.29Q-.80 -.85-.35 -1.05Q.20 -1.28 .55 -.94Q.80 -.66 .63 -.06L.74 .66Q0 .88-.74 .66Z',
 'M-.58 -.31Q-.67 -.78-.31 -1.02Q.14 -1.17 .49 -.89Q.68 -.70 .56 -.27L.42 .14Q0 .31-.42 .14Z',
 'M-.60 -.25Q-.78 -.65-.52 -.94Q-.19 -1.16 .16 -1.02Q.65 -.98 .63 -.46L.46 .09Q0 .29-.46 .09Z'
];
// Deterministic variations prevent flicker across resize and React renders.
const coats=['#182438','#211f32','#2b2333','#16292d','#302735','#202936','#35292c'];
const hairs=['#161922','#20202a','#29232a','#302728','#1a2028'];
export function HeroAudience(){
 const svg=useRef<SVGSVGElement>(null);
 const [size,setSize]=useState({w:0,h:0});
 useEffect(()=>{const parent=svg.current?.parentElement;if(!parent)return;const update=()=>{const w=parent.clientWidth,h=parent.clientHeight;setSize(old=>old.w===w&&old.h===h?old:{w,h});};update();const observer=new ResizeObserver(update);observer.observe(parent);return()=>observer.disconnect();},[]);
 const {w,h}=size;
 const rows=w>0&&h>0?audienceRows(w,h):[];
 return <svg ref={svg} className="hero-audience" viewBox={'0 0 '+Math.max(1,w)+' '+Math.max(1,h)} aria-hidden="true">
  <defs><linearGradient id="audience-rim" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c8ab83" stopOpacity=".58"/><stop offset=".70" stopColor="#626e89" stopOpacity=".12"/><stop offset="1" stopColor="#34354c" stopOpacity="0"/></linearGradient><linearGradient id="audience-seat" x2="0" y2="1"><stop stopColor="#49323c"/><stop offset="1" stopColor="#171927"/></linearGradient></defs>
  {rows.map((row,r)=><g key={r} data-audience-row={r} opacity={.83+r*.045}>{Array.from({length:row.count},(_,i)=>{
   const id=r*101+i,variation=random(id+7),scale=row.scale*(.86+.27*variation),x=(i-.55+(r%2)*.45)*row.spacing+(random(id+11)-.5)*row.spacing*.24,y=row.y+(random(id+19)-.5)*row.scale*.28,tilt=(random(id+31)-.5)*10,style=Math.floor(random(id+41)*hair.length);
   return <g key={i} data-audience-person="" transform={'translate('+x+' '+y+') scale('+scale+')'}><g transform={'rotate('+tilt+')'} className={id%13===3?'hero-audience-waiting':undefined} style={id%13===3?{animationDelay:(-random(id+53)*2.8)+'s'}:undefined}>
    <path d="M-1.18 1.92L-1.10 .84Q-.99 .54-.38 .39L-.30 .06H.30L.38 .39Q.99 .54 1.10 .84L1.18 1.92Z" fill={coats[Math.floor(random(id+23)*coats.length)]} stroke="url(#audience-rim)" strokeWidth=".035"/>
    <path d={hair[style]} fill={hairs[Math.floor(random(id+29)*hairs.length)]} stroke="url(#audience-rim)" strokeWidth=".043"/>
    {style===3&&<ellipse cx=".18" cy="-1.07" rx=".23" ry=".20" fill="#24212a" stroke="url(#audience-rim)" strokeWidth=".03"/>}
    <path d="M-.48 -.67Q-.22 -.96 .20 -.94" fill="none" stroke="#c3ac8d" strokeOpacity=".13" strokeWidth=".035" strokeLinecap="round"/>
    <path d="M-1.03 1.92V1.43Q-1.03 1.21-.78 1.18H.78Q1.03 1.21 1.03 1.43V1.92Z" fill="url(#audience-seat)" opacity=".65"/>
   </g></g>;
  })}</g>)}
 </svg>;
}
