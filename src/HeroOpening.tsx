import {useEffect,useRef,useState} from 'react';
import {Character} from './Character';
import {OPENING_MS} from './IntroChoreography';
import './hero-opening.css';

type Shot='arrival'|'portrait'|'summon'|'orbit'|'impact'|'title';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const TAU=Math.PI*2;
const names=['떡 찾기','기억력','시간 맞히기','순발력','관찰력','청각'];
const seed=(i:number)=>{const n=Math.sin(i*127.1+31.7)*43758.5453;return n-Math.floor(n);};
const shotAt=(t:number):Shot=>t<4?'arrival':t<7?'portrait':t<12?'summon':t<16.5?'orbit':t<20.2?'impact':'title';
function GameArt({index}:{index:number}){
 const id='hero-object-'+index;
 return <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id={id+'g'} x1="0" x2=".85" y2="1"><stop stopColor="#fff7cf"/><stop offset=".3" stopColor="#e8b857"/><stop offset=".67" stopColor="#aa5b25"/><stop offset="1" stopColor="#fff1ae"/></linearGradient><linearGradient id={id+'b'} x2=".65" y2="1"><stop stopColor="#78d9ff"/><stop offset=".45" stopColor="#2678b9"/><stop offset="1" stopColor="#102b58"/></linearGradient><linearGradient id={id+'r'} x2=".7" y2="1"><stop stopColor="#ffbba3"/><stop offset=".4" stopColor="#f36b56"/><stop offset="1" stopColor="#832749"/></linearGradient></defs>
 {index===0?<g stroke="#5f392c" strokeWidth="3"><ellipse cx="60" cy="84" rx="49" ry="16" fill={'url(#'+id+'g)'}/><path d="M19 77Q27 65 45 68L87 68Q101 70 101 80Q98 94 62 94Q26 93 19 77" fill="#b8753e"/>{[0,1,2].map((k)=><g key={k} transform={'translate('+(27+k*22)+' '+(57-k%2*13)+') rotate('+(-13+k*11)+')'}><rect width="28" height="29" rx="11" fill="#fff2da"/><path d="M5 8Q14 2 23 8" fill="none" stroke="#fff" strokeWidth="4"/></g>)}<path d="M13 81Q60 100 107 81" fill="none" stroke="#f9dd8a"/></g>:
 index===1?<g stroke="#523860" strokeWidth="2.5"><rect x="25" y="15" width="58" height="85" rx="8" fill={'url(#'+id+'b)'} transform="rotate(-19 54 58)"/><rect x="37" y="17" width="58" height="85" rx="8" fill="#fff4da" transform="rotate(11 66 59)"/><path d="M66 76C21 45 55 25 66 48C85 23 111 50 66 76Z" fill={'url(#'+id+'r)'}/><text x="45" y="36" fill="#9b3344" stroke="none" fontSize="17" fontWeight="900">A</text></g>:
 index===2?<g stroke="#4e3456" strokeWidth="3"><path d="M29 95L21 110M91 95L99 110" stroke={'url(#'+id+'g)'} strokeWidth="9"/><circle cx="60" cy="65" r="43" fill={'url(#'+id+'g)'}/><circle cx="60" cy="65" r="35" fill="#fff5db"/>{Array.from({length:12},(_,k)=><path key={k} d="M60 33V39" transform={'rotate('+(k*30)+' 60 65)'} stroke="#25344b" strokeWidth="2"/>)}<path d="M60 44V66L83 77" fill="none" stroke="#294363" strokeWidth="5" strokeLinecap="round"/><circle cx="60" cy="65" r="5" fill="#dc625a"/><ellipse cx="28" cy="22" rx="16" ry="11" fill={'url(#'+id+'g)'} transform="rotate(-30 28 22)"/><ellipse cx="92" cy="22" rx="16" ry="11" fill={'url(#'+id+'g)'} transform="rotate(30 92 22)"/></g>:
 index===3?<g><path d="M60 89Q79 98 56 112" fill="none" stroke="#ffe0a0" strokeWidth="3"/><path d="M55 83L65 83L70 93H50Z" fill="#ca4552"/><ellipse cx="60" cy="49" rx="38" ry="45" fill={'url(#'+id+'r)'} stroke="#542a55" strokeWidth="3"/><path d="M35 42Q35 17 55 15" fill="none" stroke="#ffe9e2" strokeWidth="8" strokeLinecap="round" opacity=".78"/></g>:
 index===4?<g stroke="#51374f" strokeWidth="2.5"><circle cx="49" cy="49" r="37" fill={'url(#'+id+'g)'}/>{[31,24,17,10].map((r,k)=><circle key={r} cx="49" cy="49" r={r} fill={k%2?'#fff1d5':'#df5d62'}/>)}<path d="M49 49L93 10" stroke="#f7d78a" strokeWidth="7"/><path d="M76 13L99 5L92 28Z" fill={'url(#'+id+'b)'}/><path d="M50 83L94 108" stroke="#715035" strokeWidth="8"/></g>:
 <g stroke="#49355b" strokeWidth="2.5"><rect x="10" y="47" width="100" height="44" rx="10" fill={'url(#'+id+'g)'} transform="rotate(-12 60 69)"/>{[0,1,2,3,4].map((k)=><rect key={k} x={18+k*17} y={28+k*5} width="14" height={61-k*7} rx="5" fill={['#e86469','#f1ac58','#f3df85','#55c8ba','#5f9fef'][k]} transform="rotate(-12 60 60)"/>)}<path d="M77 95L106 12" stroke="#fff0ba" strokeWidth="6" strokeLinecap="round"/><circle cx="107" cy="12" r="9" fill={'url(#'+id+'r)'}/></g>}
 </svg>;
}
function Arena(){
 return <svg className="hero-arena" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="ha-sky" x2="0" y2="1"><stop stopColor="#070a1d"/><stop offset=".55" stopColor="#193458"/><stop offset="1" stopColor="#0b142c"/></linearGradient><radialGradient id="ha-sun"><stop stopColor="#fff3c2" stopOpacity=".92"/><stop offset=".26" stopColor="#e6a955" stopOpacity=".45"/><stop offset="1" stopColor="#d9a651" stopOpacity="0"/></radialGradient><linearGradient id="ha-stone" x2=".85" y2="1"><stop stopColor="#2a4467"/><stop offset=".42" stopColor="#131f3b"/><stop offset="1" stopColor="#060b1b"/></linearGradient><linearGradient id="ha-gold" x2="0" y2="1"><stop stopColor="#ffe4a0"/><stop offset=".45" stopColor="#a56d37"/><stop offset="1" stopColor="#332845"/></linearGradient></defs>
 <rect width="1600" height="900" fill="url(#ha-sky)"/><circle cx="800" cy="355" r="470" fill="url(#ha-sun)"/>
 {Array.from({length:10},(_,i)=><g key={i} opacity={.2+i*.027}><path d={'M'+(i*180-140)+' 470L'+(i*180-100)+' 250L'+(i*180-57)+' 250L'+(i*180-22)+' 470Z'} fill="#203a60" stroke="#567c9e" strokeWidth="2"/></g>)}
 <path d="M0 580V238L210 130L390 215V580M1600 580V238L1390 130L1210 215V580" fill="#101d35" stroke="#54748e" strokeWidth="3"/>
 {[-1,1].map(s=><g key={s} transform={s===1?'translate(1600 0) scale(-1 1)':undefined}><path d="M0 152L215 62L395 171V210L215 120L0 205Z" fill="url(#ha-gold)" stroke="#f5cd83" strokeWidth="2"/>{[24,150,276].map((x,i)=><g key={x}><path d={'M'+x+' '+(184-i%2*22)+'L'+(x+52)+' '+(165+i*12)+'V590H'+x+'Z'} fill="url(#ha-stone)" stroke="#6b839d" strokeWidth="2"/><path d={'M'+(x+6)+' 214V549'} stroke="#d0a96e" strokeWidth="3" opacity=".7"/></g>)}</g>)}
 <path d="M410 540V265Q800 -105 1190 265V540" fill="none" stroke="#0a1228" strokeWidth="60"/><path d="M410 540V265Q800 -105 1190 265V540" fill="none" stroke="url(#ha-gold)" strokeWidth="9"/><path d="M450 540V280Q800 -52 1150 280V540" fill="none" stroke="#7398b5" strokeWidth="3" opacity=".7"/>
 <path d="M0 580L800 490L1600 580V900H0Z" fill="#111d35" stroke="#577d9a" strokeWidth="2"/>{Array.from({length:17},(_,i)=><path key={i} d={'M800 490L'+(i*140-320)+' 900'} stroke="#49617e" opacity=".6" strokeWidth="2"/>)}{[600,643,704,790,895].map(y=><path key={y} d={'M0 '+y+'H1600'} stroke="#5d7794" opacity=".45" strokeWidth="2"/>)}<ellipse cx="800" cy="690" rx="340" ry="100" fill="#0c172c" stroke="#a87b46" strokeWidth="5"/><ellipse cx="800" cy="681" rx="313" ry="79" fill="#182c46" stroke="#e6be77" strokeWidth="3"/><ellipse cx="800" cy="681" rx="266" ry="62" fill="none" stroke="#5a9db8" strokeWidth="2" strokeDasharray="22 9"/>
 </svg>;
}
export function HeroOpening({getAudioTime,finish}:{getAudioTime:()=>number|null;finish:()=>void}){
 const root=useRef<HTMLDivElement>(null),actor=useRef<HTMLDivElement>(null),world=useRef<HTMLDivElement>(null),props=useRef<(HTMLDivElement|null)[]>([]),fx=useRef<HTMLDivElement>(null);
 const callbacks=useRef({getAudioTime,finish});callbacks.current={getAudioTime,finish};
 const [shot,setShot]=useState<Shot>('arrival');
 useEffect(()=>{const el=root.current,a=actor.current,w=world.current,e=fx.current;if(!el||!a||!w||!e)return;
 let raf=0,ended=false,prev:Shot='arrival',last=0;const start=performance.now(),duration=OPENING_MS/1000;
 let envelope:number[]=[];let disposed=false;void fetch('/audio/bgm/intro-cues.json').then(r=>r.ok?r.json():null).then(v=>{if(!disposed&&Array.isArray(v?.energy))envelope=v.energy;}).catch(()=>{});
 const render=(now:number)=>{if(ended)return;const wall=(now-start)/1000,media=callbacks.current.getAudioTime();const t=Math.max(last,Math.min(duration,media===null?wall:media));last=t;
 if(t>=duration-.035||wall>45){ended=true;callbacks.current.finish();return;}
 const s=shotAt(t);if(s!==prev){prev=s;setShot(s);}
 const W=el.clientWidth,H=el.clientHeight,U=Math.min(W,H),wide=W/H>1.2;
 const amp=envelope[Math.floor(t*20)]??.45,arrival=ease(t/3.8),por=ease((t-4)/3),summon=ease((t-7)/1.25),orb=ease((t-12)/4.5),imp=ease((t-16.5)/3.7),out=ease((t-20.2)/.6);
 let x=.5,y=.57,scale=1,bg=1,pan=0,roll=0,tilt=0;
 if(s==='arrival'){x=mix(.37,.5,arrival);y=mix(.50,.57,arrival);scale=mix(.37,.98,arrival);bg=mix(1.04,1.26,arrival);pan=mix(12,-8,arrival);}
 if(s==='portrait'){x=wide?.47:.5;y=mix(.77,.86,por);scale=mix(2.20,2.60,por);bg=mix(1.42,1.57,por);pan=mix(-35,-55,por);roll=-3;}
 if(s==='summon'){x=.5;y=.58;scale=mix(1.02,.90,summon);bg=1.17;pan=10*Math.sin(t-7);roll=1.5*Math.sin(t-7);}
 if(s==='orbit'){const angle=(t-12)/4.5*Math.PI; x=.5+Math.sin(angle)*.065;y=.56;scale=1.02+.13*Math.sin(angle);bg=1.22;pan=62*Math.sin(angle);roll=5*Math.sin(angle);tilt=9*Math.sin(angle);}
 if(s==='impact'){x=.5;y=.57;scale=mix(1.15,.72,imp);bg=mix(1.38,1.02,imp);pan=mix(-18,0,imp);roll=-5*(1-imp);}
 if(s==='title'){x=.5;y=.60;scale=.7;bg=1.08;}
 const actorH=U*.82*scale;
 a.style.width=actorH*184/249+'px';a.style.height=actorH+'px';a.style.transform='translate3d('+x*W+'px,'+y*H+'px,0) translate(-50%,-50%) rotate('+roll+'deg)';a.style.opacity=String(1-out);
 a.style.filter='brightness('+mix(.15,1.06,ease((t-.2)/3.5))+') drop-shadow(0 0 '+(8+amp*12)+'px #75ccff77) drop-shadow(2px 5px 2px #05081caa)';
 w.style.transform='translate3d('+pan+'px,'+(s==='portrait'?H*.10:0)+'px,0) scale('+bg+') rotate('+(-roll*.45)+'deg) skewX('+tilt*.15+'deg)';
 el.style.setProperty('--power',String(clamp((.38+amp*.62)*summon*(1-out))));el.style.setProperty('--charge',String(s==='impact'?Math.sin(imp*Math.PI):0));el.style.setProperty('--reveal',String(out));el.style.setProperty('--light',String(.32+amp*.42));el.style.setProperty('--ring-turn',(t*24)+'deg');
 const base=wide?Math.min(W*.36,U*.72):W*.36, ry=U*.27;
 props.current.forEach((p,i)=>{if(!p)return;const born=ease((t-7.25-i*.54)/.64),angle=i*TAU/6+(t-8)*.78+orb*1.1;const z=Math.sin(angle),flight=ease((t-17.7-i*.14)/2.35);const radius=base*(.66+.34*summon)*(1-.93*flight),py=(.44*H+Math.sin(angle)*ry*(1-.85*flight));const px=W*.5+Math.cos(angle)*radius+x*W*.08-W*.04;
 const focus=(s==='summon'&&Math.floor(Math.max(0,t-7.25)/.54)===i)?1.12:1;
 const size=U*(wide?.21:.24)*(.80+.30*z)*born*focus*(1+.8*Math.sin(flight*Math.PI));
 p.style.width=size+'px';p.style.height=size+'px';p.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%) rotate('+Math.cos(angle)*18+'deg) rotateY('+Math.sin(angle*.7)*20+'deg)';p.style.opacity=String(born*(1-ease((flight-.78)/.22))*(s==='title'?0:1));p.style.zIndex=z>0?String(8+Math.round(z*3)):'3';});
 e.style.opacity=String((.25+.45*amp)*summon*(1-out));raf=requestAnimationFrame(render);
 };raf=requestAnimationFrame(render);return()=>{disposed=true;ended=true;cancelAnimationFrame(raf);};
 },[]);
 const motion=shot==='arrival'?'walk':shot==='portrait'?'idle':shot==='title'?'idle':'film-conduct';
 return <div ref={root} className="hero-opening" data-shot={shot} aria-hidden="true">
 <div ref={world} className="hero-world"><Arena/><div className="hero-gate-light"/><div className="hero-ground-light"/></div>
 <div className="hero-back-glow"/><div className="hero-rings"><i/><i/><i/></div>
 <div ref={actor} className="hero-actor"><Character face={shot==='arrival'?'neutral':shot==='impact'?'angry':'smile'} costume="tuxedo" motion={motion} once={motion==='film-conduct'} cleanFace direction={1}/></div>
 {names.map((n,i)=><div className="hero-prop" key={n} ref={node=>{props.current[i]=node;}}><GameArt index={i}/><span>{n}</span></div>)}
 <div ref={fx} className="hero-energy">{Array.from({length:34},(_,i)=><i key={i} style={{left:(seed(i+3)*100)+'%',top:(seed(i+99)*100)+'%',animationDelay:(-seed(i+15)*3)+'s',animationDuration:(1.1+seed(i+45)*2)+'s'}}/>)}</div>
 <div className="hero-speed-lines"/><div className="hero-impact-glow"/><div className="hero-vignette"/><div className="hero-film-bars"/>
 <div className="hero-film-title"><div className="hero-title-rule"/><p>박종범의</p><h2>브레인<span>서바이버</span></h2><div className="hero-title-rule"/><small>2026 FAMILY GAME SHOW</small></div>
 </div>;
}
