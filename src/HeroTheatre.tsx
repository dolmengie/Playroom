import {useEffect,useRef} from 'react';
import {cameraAt,theatreAt,entranceAt,ease,BURST_AT} from './HeroBlocking';

// Screen-space stage and its proscenium share the host's camera and shoe plane.
// SVG leaf geometry rotates around fixed side hinges instead of sliding off screen.
export function HeroTheatre({getTime}:{getTime:()=>number}){
 const svg=useRef<SVGSVGElement>(null),floor=useRef<SVGPathElement>(null),rays=useRef<SVGGElement>(null),deck=useRef<SVGGElement>(null),gate=useRef<SVGGElement>(null),left=useRef<SVGGElement>(null),right=useRef<SVGGElement>(null),beam=useRef<SVGGElement>(null),entranceLights=useRef<SVGGElement>(null),spot=useRef<SVGGElement>(null);
 useEffect(()=>{const el=svg.current,root=el?.parentElement;if(!el||!root)return;let raf=0,W=root.clientWidth,H=root.clientHeight,viewW=0,viewH=0;const measure=()=>{W=root.clientWidth;H=root.clientHeight;};const observer=new ResizeObserver(measure);observer.observe(root);const lines=rays.current?.querySelectorAll('path'),ray=spot.current?.querySelector('path');
 const draw=()=>{if(W<2||H<2){raf=requestAnimationFrame(draw);return;}
 const t=getTime(),s=theatreAt(t,W,H),cam=cameraAt(t,W,H),e=entranceAt(t);
 if(viewW!==W||viewH!==H){viewW=W;viewH=H;el.setAttribute('viewBox','0 0 '+W+' '+H);}el.dataset.floorY=cam.footY.toFixed(2);el.dataset.aperture=s.aperture.toFixed(2);el.dataset.stageY=s.y.toFixed(2);el.dataset.thresholdY=s.thresholdY.toFixed(2);el.dataset.doorOpen=e.door.toFixed(3);
 floor.current?.setAttribute('d','M0 '+s.horizon+'H'+W+'V'+H+'H0Z');
 lines?.forEach((p,i)=>{if(i<9){const x=(i-4)*W*.33+W*.5;p.setAttribute('d','M'+s.x+' '+s.horizon+'L'+x+' '+H);}else{const f=(i-8)/6,y=s.horizon+(H-s.horizon)*f*f;p.setAttribute('d','M0 '+y+'H'+W);}});
 // The floor extends toward the audience; the host's shoes land on its actual top plane.
 const k=s.size/300;deck.current?.setAttribute('transform','translate('+s.x+' '+s.y+') scale('+k+')');
 deck.current?.setAttribute('opacity',String(1-ease((t-BURST_AT)/.3)));
 gate.current?.setAttribute('transform','translate('+s.x+' '+s.thresholdY+') scale('+s.gateScale+')');
 gate.current?.setAttribute('opacity',String(s.gateOpacity));
 if(t<4.7){const angle=e.door*Math.PI*.49,cos=Math.max(.035,Math.cos(angle)),skew=Math.sin(angle)*.16;
 left.current?.setAttribute('transform','translate(-121 0) matrix('+cos+' '+skew+' 0 1 0 0)');
 right.current?.setAttribute('transform','translate(121 0) matrix('+(-cos)+' '+skew+' 0 1 0 0)');
 beam.current?.setAttribute('opacity',String(.16+.60*e.door*(1-e.frontLight*.72)));
 const lights=entranceLights.current;lights?.setAttribute('transform','scale('+W+' '+H+')');lights?.setAttribute('opacity',String(.95*(1-ease((t-3.3)/1.2))));
 const aim=spot.current;aim?.setAttribute('transform','translate('+cam.x+' '+cam.footY+') scale('+Math.min(W,H)+')');aim?.setAttribute('opacity',String((.25+.75*e.frontLight)*e.visible*(1-ease((t-3.3)/1.2))));const top=-(cam.footY+H*.08)/Math.min(W,H);ray?.setAttribute('d','M-.028 '+top+'H.028L.24 .012H-.24Z');}else{entranceLights.current?.setAttribute('opacity','0');spot.current?.setAttribute('opacity','0');}
 el.style.setProperty('--stage-glow',String(.45+.25*e.frontLight));raf=requestAnimationFrame(draw);};
 draw();return()=>{observer.disconnect();cancelAnimationFrame(raf);};
 },[getTime]);
 const leaf=()=><><path d="M0 0V-244Q0-326 121-344V0Z" fill="url(#ht-door)" stroke="#e7bf78" strokeWidth="3"/><path d="M13-12V-241Q13-308 108-327V-12Z" fill="none" stroke="#b78349" strokeWidth="2"/><path d="M22-20V-228Q22-292 99-310V-20Z" fill="#442638" stroke="#8e5c3e" strokeWidth="2"/><path d="M34-34V-218Q34-270 87-287V-34Z" fill="url(#ht-inlay)" stroke="#c18c52" strokeWidth="1.4"/><path d="M35-73H86M35-151H86" stroke="#e5b971" strokeOpacity=".54" strokeWidth="2"/><path d="M48-122L61-142 74-122 61-102Z" fill="none" stroke="#e9c384" strokeWidth="2"/><path d="M102-161V-129" stroke="#fff0c5" strokeWidth="5" strokeLinecap="round"/><path d="M0-276V-24" stroke="#6d4b34" strokeWidth="4"/><circle cx="5" cy="-52" r="3" fill="#e5b971"/></>;
 return <svg ref={svg} className="hero-theatre" viewBox="0 0 1 1" aria-hidden="true">
 <defs>
  <linearGradient id="ht-floor" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1d2b42"/><stop offset=".45" stopColor="#111d31"/><stop offset="1" stopColor="#080e20"/></linearGradient>
  <linearGradient id="ht-deck" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3d4c60"/><stop offset=".48" stopColor="#2b3a50"/><stop offset="1" stopColor="#172338"/></linearGradient>
  <linearGradient id="ht-rim" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d9ac69"/><stop offset=".3" stopColor="#785139"/><stop offset="1" stopColor="#251b27"/></linearGradient>
  <linearGradient id="ht-gold" x1="0" x2="1" y2=".7"><stop stopColor="#65432d"/><stop offset=".24" stopColor="#d6a65c"/><stop offset=".48" stopColor="#fff1c2"/><stop offset=".68" stopColor="#b27b43"/><stop offset="1" stopColor="#5b382a"/></linearGradient>
  <linearGradient id="ht-door" x1="0" x2="1" y2=".3"><stop stopColor="#2b2232"/><stop offset=".55" stopColor="#693543"/><stop offset="1" stopColor="#3a2635"/></linearGradient>
  <linearGradient id="ht-inlay" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#724451"/><stop offset=".5" stopColor="#3e293b"/><stop offset="1" stopColor="#56313d"/></linearGradient>
  <radialGradient id="ht-tunnel"><stop stopColor="#fff4c9"/><stop offset=".27" stopColor="#e0b875"/><stop offset=".64" stopColor="#6e4e42"/><stop offset="1" stopColor="#1a2035"/></radialGradient>
  <radialGradient id="ht-pool"><stop stopColor="#ffe5af" stopOpacity=".48"/><stop offset=".62" stopColor="#e4b66c" stopOpacity=".12"/><stop offset="1" stopColor="#e4b66c" stopOpacity="0"/></radialGradient>
  <linearGradient id="ht-beam" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff3c0" stopOpacity=".9"/><stop offset="1" stopColor="#f3c77e" stopOpacity="0"/></linearGradient>
  <linearGradient id="ht-spot-ray" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff7db" stopOpacity=".10"/><stop offset=".42" stopColor="#ffe7ae" stopOpacity=".32"/><stop offset="1" stopColor="#fff4d0" stopOpacity=".10"/></linearGradient>
  <radialGradient id="ht-lamp"><stop stopColor="#fff"/><stop offset=".15" stopColor="#fff4cf"/><stop offset=".38" stopColor="#ffcc79" stopOpacity=".6"/><stop offset="1" stopColor="#ffcc79" stopOpacity="0"/></radialGradient>
  <linearGradient id="ht-curtain" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#271528"/><stop offset=".48" stopColor="#732c46"/><stop offset=".73" stopColor="#441b35"/><stop offset="1" stopColor="#180f25"/></linearGradient>
 </defs>
 <path ref={floor} fill="url(#ht-floor)"/><g ref={rays} fill="none" stroke="#7994ad" strokeWidth=".75" opacity=".17">{Array.from({length:14},(_,i)=><path key={i}/>)}</g>
 <g ref={entranceLights} className="hero-entrance-decor" opacity="0">
 {[-1,1].map(side=><g key={side} transform={side===-1?'translate(1 0) scale(-1 1)':undefined}>
 <path d="M0 0H.32Q.23 .1 .14 .16L.1 .68H0Z" fill="url(#ht-curtain)" stroke="#b88750" strokeWidth=".002"/>
 {Array.from({length:6},(_,i)=><path key={i} d={'M'+(.012+i*.035)+' 0 Q'+(.04+i*.019)+' .22 '+(.015+i*.013)+' .56'} fill="none" stroke="#e0a968" strokeOpacity=".21" strokeWidth=".002"/>)}
 <path d="M0 .13Q.17 .1 .27 .015" fill="none" stroke="#e2bc7d" strokeWidth=".005"/>
 <path d="M.035 .13L.27 .68L.48 .67Z" fill="#74c9ff" opacity=".13"/>
 <path d="M.115 .08L.29 .67L.46 .67Z" fill="#ffdc96" opacity=".13"/>
 {Array.from({length:7},(_,i)=><g key={i}><ellipse cx={.038+i*.023} cy={.14-i*.012} rx=".025" ry=".021" fill="url(#ht-lamp)"/><ellipse cx={.038+i*.023} cy={.14-i*.012} rx=".003" ry=".002" fill="#fff6ce"/></g>)}
 <path d="M.025 .57H.105V.76H.025Z" fill="#192339" stroke="#ac885d" strokeWidth=".002"/>
 {Array.from({length:5},(_,i)=><ellipse key={i} cx=".065" cy={.59+i*.032} rx=".023" ry=".019" fill="url(#ht-lamp)"/>)}
 </g>)}
 </g>
 <g ref={deck} className="hero-stage-deck">
  <path d="M-94-47H94L193 27H-193Z" fill="url(#ht-deck)" stroke="#b89058" strokeWidth="1.6"/>
  <path d="M-87-46L-161 24M87-46L161 24" fill="none" stroke="#e0bd83" opacity=".7" strokeWidth="1.5"/>
  <ellipse cy="13" rx="216" ry="44" fill="#090f20" opacity=".68"/>
  <path d="M-216 0A216 43 0 0 0 216 0V9A216 43 0 0 1-216 9Z" fill="url(#ht-rim)"/>
  <ellipse rx="216" ry="43" fill="url(#ht-deck)" stroke="#e5bc7b" strokeWidth="2"/>
  <ellipse rx="201" ry="37" fill="none" stroke="#ad8554" strokeWidth="1" opacity=".76"/>
  <ellipse rx="132" ry="32" fill="url(#ht-pool)" opacity=".88"/>
  <path d="M-124 30Q0 48 124 30" fill="none" stroke="#ffe5a4" strokeWidth="1.6" opacity=".8"/>
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}><path d="M143 33L167 29" stroke="#ffe5a4" strokeWidth="2.2" strokeLinecap="round"/><path d="M177 24L190 20" stroke="#ffe5a4" strokeWidth="1.6" strokeLinecap="round"/></g>)}
 </g>
 <g ref={gate} className="hero-theatre-gate">
  <path d="M-167 4V-244Q-167-376 0-380Q167-376 167-244V4Z" fill="#161c2d" stroke="#82613f" strokeWidth="3"/>
  <path d="M-144 0V-244Q-144-352 0-363Q144-352 144-244V0Z" fill="url(#ht-gold)" stroke="#ffdf9e" strokeWidth="2"/>
  <path d="M-121 0V-244Q-121-326 0-344Q121-326 121-244V0Z" fill="url(#ht-tunnel)" stroke="#452f2e" strokeWidth="4"/>
  <path d="M-104 0V-228Q-104-301 0-317Q104-301 104-228V0M-78-10V-219Q-78-279 0-289Q78-279 78-219V-10" fill="none" stroke="#fff2c4" strokeOpacity=".43" strokeWidth="2"/>
  <g ref={beam}><path d="M-67-265H67L116 0H-116Z" fill="url(#ht-beam)"/><ellipse cy="-8" rx="103" ry="13" fill="url(#ht-pool)"/></g>
  <g ref={left} className="theatre-leaf left">{leaf()}</g><g ref={right} className="theatre-leaf right">{leaf()}</g>
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}><path d="M-170 3H-119V-13H-170Z M-169-239H-119V-256H-169Z" fill="url(#ht-gold)" stroke="#b78952" strokeWidth="1.2"/><rect x="-159" y="-240" width="30" height="227" rx="3" fill="url(#ht-gold)"/><path d="M-151-230V-25M-145-230V-25M-139-230V-25" stroke="#5d3e2d" strokeOpacity=".55" strokeWidth="1.5"/><path d="M-161-258Q-148-272-131-258" fill="none" stroke="#ffe0a0" strokeWidth="2"/></g>)}
  <path d="M-157-246Q-157-369 0-375Q157-369 157-246" fill="none" stroke="#f0ce92" strokeWidth="2.5"/>
  {Array.from({length:15},(_,i)=>{const a=Math.PI+i*Math.PI/14;return <circle key={i} cx={Math.cos(a)*151} cy={-245+Math.sin(a)*123} r="2.7" fill="#fff0c3" stroke="#b8874b" strokeWidth=".7"/>;})}
  <path d="M-16-371L0-384 16-371 0-358Z" fill="#f3d196" stroke="#fff1c6" strokeWidth="1.6"/>
  <path d="M-144 0H144" stroke="#f4d398" strokeWidth="3"/>
 </g>
 <g ref={spot} className="hero-host-spotlight" opacity="0"><path d="M-.028-1.4H.028L.24 .012H-.24Z" fill="url(#ht-spot-ray)"/><ellipse rx=".24" ry=".045" fill="url(#ht-pool)"/><ellipse rx=".12" ry=".022" fill="url(#ht-lamp)" opacity=".62"/><ellipse cy="-1.05" rx=".13" ry=".13" fill="url(#ht-lamp)" opacity=".48"/></g>
 </svg>;
}
