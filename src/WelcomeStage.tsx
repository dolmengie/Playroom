import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {ArrowRight, Sparkles, Trophy} from 'lucide-react';
import {Character,Portrait} from './Character';
import {CinemaLighting} from './CinemaLighting';
import {OrbitShow3D} from './OrbitShow3D';
import {PRELUDE_MS,OPENING_MS} from './IntroChoreography';
const sparks=Array.from({length:26},(_,i)=>({x:(i*37+11)%98,y:(i*53+9)%92,size:2+(i%4)*1.5,delay:-(i%7)*.54,duration:3.8+(i%5)*.64}));
function StageLights({compact=false}:{compact?:boolean}){
 return <div className={'luminous-atmosphere'+(compact?' compact':'')} aria-hidden="true">
  <div className="luminous-halo"/><div className="luminous-beam beam-left"/><div className="luminous-beam beam-right"/><div className="luminous-beam beam-center"/>
  <div className="luminous-floor"><div className="luminous-grid"/><div className="luminous-floor-ring"/></div>
  <div className="luminous-orbits"><i/><i/><i/></div>
  {sparks.slice(0,compact?12:26).map((p,i)=><span key={i} className="luminous-spark" style={{'--x':p.x+'%','--y':p.y+'%','--size':p.size+'px','--delay':p.delay+'s','--duration':p.duration+'s'} as CSSProperties}/>)}
 </div>;
}
export function LobbyLights(){return <StageLights compact/>;}
// One finite cinematic. All times are in milliseconds from the same start.
export const WELCOME_DURATION=OPENING_MS;
type IntroPhase='waiting'|'prelude'|'arrive'|'greet'|'bow'|'present'|'orbit'|'run'|'jump'|'impact'|'title'|'settle'|'reveal'|'ready';
const timeline:readonly [number,IntroPhase][]=[[1100,'greet'],[2250,'bow'],[3750,'present'],[4250,'orbit'],[6500,'run'],[7150,'jump'],[7600,'impact'],[7800,'title'],[8850,'settle'],[9250,'reveal']];
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function CinematicActor({phase,start}:{phase:IntroPhase;start:number}){
 const motion=phase==='arrive'?'walk':phase==='run'?'run':phase==='jump'?'jump':phase==='bow'?'formal-bow':(phase==='present'||phase==='orbit')?'present':phase==='greet'?'greet':'idle';
 return <div className="cinema-actor" data-motion={motion} aria-hidden="true"><div className="cinema-actor-shadow"/><div className="cinema-actor-body"><Character face="neutral" costume="tuxedo" motion="cinematic-host" once direction={1} cinematicStart={start}/></div><div className="cinema-speed-lines"><i/><i/><i/></div></div>;
}
export function WelcomeStage({enter,audioReady,audioEnabled,restartSound,stopSound}:{enter:()=>void;audioReady:boolean;audioEnabled:boolean;restartSound:()=>void;stopSound:()=>void}){
 const [phase,setPhase]=useState<IntroPhase>('ready');
 const [playId,setPlayId]=useState(0);const startAt=useRef(0);
 const stage=useRef<HTMLElement>(null),anchor=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null),entry=useRef<HTMLButtonElement>(null);
 const ready=phase==='ready',waiting=phase==='waiting',playing=!ready&&!waiting,mainPlaying=playing&&phase!=='prelude';
 useEffect(()=>{if(!waiting)return;const begin=()=>{startAt.current=performance.now()+PRELUDE_MS;setPhase('prelude');};if(audioReady||!audioEnabled){begin();return;}const timer=window.setTimeout(begin,1800);return()=>window.clearTimeout(timer);},[waiting,audioReady,audioEnabled]);
 const finishRef=useRef(enter);finishRef.current=enter;const stopRef=useRef(stopSound);stopRef.current=stopSound;
 useLayoutEffect(()=>{const el=stage.current,target=anchor.current,title=heading.current;if(!el||!target||!title)return;
 const measure=()=>{const a=el.getBoundingClientRect(),b=target.getBoundingClientRect();const x=b.left+b.width/2-a.left,y=b.top+b.height/2-a.top;const tx=b.left-a.left+target.clientLeft+title.offsetLeft+title.offsetWidth/2,ty=b.top-a.top+target.clientTop+title.offsetTop+title.offsetHeight/2;el.style.setProperty('--impact-x',x+'px');el.style.setProperty('--impact-y',y+'px');el.style.setProperty('--greet-x',(a.width*.5-x)+'px');el.style.setProperty('--greet-y',(a.height*.43-y)+'px');el.style.setProperty('--title-x',tx+'px');el.style.setProperty('--title-y',ty+'px');el.style.setProperty('--title-dx',(a.width/2-tx)+'px');el.style.setProperty('--title-dy',(a.height/2-ty)+'px');el.style.setProperty('--title-w',title.offsetWidth+'px');el.style.setProperty('--title-h',title.offsetHeight+'px');el.style.setProperty('--title-font',getComputedStyle(title).fontSize);el.style.setProperty('--title-cover',String(Math.max(1.05,Math.min(a.width*.95/Math.max(1,title.offsetWidth),a.height*.88/Math.max(1,title.offsetHeight)))));};
 measure();const ro=new ResizeObserver(measure);ro.observe(el);ro.observe(target);ro.observe(title);return()=>ro.disconnect();},[playId]);
 useEffect(()=>{if(ready)return;const media=window.matchMedia('(prefers-reduced-motion: reduce)');const stop=()=>{if(media.matches){stopRef.current();finishRef.current();}};media.addEventListener('change',stop);return()=>media.removeEventListener('change',stop);},[ready]);
 useEffect(()=>{if(!playing)return;const timers=timeline.map(([ms,next])=>window.setTimeout(()=>setPhase(next),Math.max(0,startAt.current+ms-performance.now())));timers.push(window.setTimeout(()=>setPhase('arrive'),Math.max(0,startAt.current-performance.now())));timers.push(window.setTimeout(()=>{stopRef.current();finishRef.current();},Math.max(0,startAt.current+OPENING_MS-PRELUDE_MS-performance.now())));return()=>timers.forEach(window.clearTimeout);},[playId,playing]);
 const skip=()=>{stopSound();enter();};
 const startOpening=()=>{if(!ready)return;if(reduced()){enter();return;}restartSound();setPhase('waiting');setPlayId(n=>n+1);};
 return <section ref={stage} className={'welcome-stage cinema-stage'+(playing?' cinema-playing':' cinema-ready')+(phase==='prelude'?' cinema-prelude':'')} data-intro-phase={phase} data-intro-start={startAt.current} aria-label="브레인 서바이버 시작 화면">
  <StageLights/>
  {mainPlaying&&<><CinemaLighting key={'lights'+playId} stage={stage}/><OrbitShow3D key={'orbit'+playId} stage={stage}/></>}
  <div className="welcome-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <header className="welcome-kicker"><span/><Sparkles size={15}/> 2026 FAMILY GAME SHOW <span/></header>
  <div className="welcome-composition">
   <div className="welcome-medallion" aria-hidden="true"><div className="medallion-back"/><div className="medallion-rim"/><div className="welcome-portrait"><Portrait face="neutral"/></div><span className="welcome-medal-star">✦</span></div>
   <div className="welcome-logo-wrap"><div className="welcome-logo-slot" ref={anchor}><div className="welcome-logo" role="group" aria-label="박종범의 브레인 서바이버"><span className="welcome-host">박종범의</span><h1 ref={heading}>브레인<span>서바이버</span></h1><div className="welcome-logo-shine" aria-hidden="true"/></div></div>
   <div className="welcome-ribbon"><span/> BRAIN SURVIVOR <span/></div><p className="welcome-tagline">오늘의 주인공은 우리 가족!</p></div>
  </div>
  <div className="welcome-action"><button ref={entry} type="button" className="welcome-enter" disabled={!ready} onClick={startOpening}><span className="welcome-button-glint" aria-hidden="true"/><span>{waiting?'오프닝 준비 중':'입장하기'}</span><ArrowRight size={22}/></button><div className="welcome-caption"><Trophy size={14}/> 함께 웃고, 함께 도전하는 시간</div></div>
  {phase==='prelude'&&<div className="cinema-prelude-scene" aria-hidden="true"><div className="prelude-atmosphere"/><div className="prelude-beam prelude-left"/><div className="prelude-beam prelude-right"/><div className="prelude-horizon"/><div className="prelude-flares"/><div className="prelude-vignette"/></div>}
  {mainPlaying&&<div className="cinema-animation" key={playId} aria-hidden="true"><div className="cinema-proscenium"/><div className="cinema-stage-podium"/><CinematicActor phase={phase} start={startAt.current}/><div className="cinema-title-trim"/><div className="cinema-impact-flash"/><div className="cinema-flying-title">브레인<span>서바이버</span></div></div>}
  {!ready&&<button type="button" className="cinema-skip" onClick={skip}>건너뛰기 <span aria-hidden="true">»</span></button>}
 </section>;
}
