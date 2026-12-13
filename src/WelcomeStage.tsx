import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {ArrowRight, Sparkles, Trophy, Volume2} from 'lucide-react';
import {Portrait} from './Character';
import {HeroOpening} from './HeroOpening';
import {OPENING_MS} from './IntroChoreography';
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
type IntroPhase='ready'|'waiting'|'film';
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function WelcomeStage({enter,audioReady,audioEnabled,restartSound,stopSound,getIntroTime,voiceVolume,duckVoice,welcomeMusicBlocked,startWelcomeMusic}:{welcomeMusicBlocked:boolean;startWelcomeMusic:()=>void;enter:()=>void;audioReady:boolean;audioEnabled:boolean;restartSound:()=>void;stopSound:()=>void;getIntroTime:()=>number|null;voiceVolume:number;duckVoice:(on:boolean)=>void}){
 const [phase,setPhase]=useState<IntroPhase>('ready');
 const [playId,setPlayId]=useState(0);
 const stage=useRef<HTMLElement>(null),anchor=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null),entry=useRef<HTMLButtonElement>(null);
 const ready=phase==='ready',waiting=phase==='waiting',playing=phase==='film';
 useEffect(()=>{if(!waiting)return;const begin=()=>setPhase('film');if(audioReady||!audioEnabled){begin();return;}const timer=window.setTimeout(begin,1800);return()=>window.clearTimeout(timer);},[waiting,audioReady,audioEnabled]);
 const finishRef=useRef(enter);finishRef.current=enter;const stopRef=useRef(stopSound);stopRef.current=stopSound;
 useLayoutEffect(()=>{const el=stage.current,target=anchor.current,title=heading.current;if(!el||!target||!title)return;
 const measure=()=>{const a=el.getBoundingClientRect(),b=target.getBoundingClientRect();const x=b.left+b.width/2-a.left,y=b.top+b.height/2-a.top;const h=title.getBoundingClientRect(),tx=h.left+h.width/2-a.left,ty=h.top+h.height/2-a.top;el.style.setProperty('--impact-x',x+'px');el.style.setProperty('--impact-y',y+'px');el.style.setProperty('--greet-x',(a.width*.5-x)+'px');el.style.setProperty('--greet-y',(a.height*.43-y)+'px');el.style.setProperty('--title-x',tx+'px');el.style.setProperty('--title-y',ty+'px');el.style.setProperty('--title-dx',(a.width/2-tx)+'px');el.style.setProperty('--title-dy',(a.height/2-ty)+'px');el.style.setProperty('--title-w',title.offsetWidth+'px');el.style.setProperty('--title-h',title.offsetHeight+'px');el.style.setProperty('--title-font',getComputedStyle(title).fontSize);el.style.setProperty('--title-cover',String(Math.max(1.05,Math.min(a.width*.95/Math.max(1,title.offsetWidth),a.height*.88/Math.max(1,title.offsetHeight)))));};
 measure();let frame=requestAnimationFrame(measure);void document.fonts?.ready.then(()=>{if(el.isConnected)measure();});const ro=new ResizeObserver(measure);ro.observe(el);ro.observe(target);ro.observe(title);return()=>{cancelAnimationFrame(frame);ro.disconnect();};},[playId]);
 useEffect(()=>{if(ready)return;const media=window.matchMedia('(prefers-reduced-motion: reduce)');const stop=()=>{if(media.matches){stopRef.current();finishRef.current();}};media.addEventListener('change',stop);return()=>media.removeEventListener('change',stop);},[ready]);
 const skip=()=>{stopSound();enter();};
 const startOpening=()=>{if(!ready)return;if(reduced()){enter();return;}restartSound();setPhase('waiting');setPlayId(n=>n+1);};
 return <section ref={stage} className={'welcome-stage cinema-stage'+(playing?' cinema-playing':' cinema-ready')} data-intro-phase={phase} aria-label="브레인 서바이버 시작 화면">
  <StageLights/>
  <div className="welcome-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <header className="welcome-kicker"><span/><Sparkles size={15}/> 2026 FAMILY YEAR-END SPECIAL <span/></header>
  <div className="welcome-composition">
   <div className="welcome-medallion" aria-hidden="true"><div className="medallion-back"/><div className="medallion-rim"/><div className="welcome-portrait"><Portrait face="neutral"/></div><span className="welcome-medal-star">✦</span></div>
   <div className="welcome-logo-wrap"><div className="welcome-logo-slot" ref={anchor}><div className="welcome-logo" role="group" aria-label="박종범의 브레인 서바이버"><span className="welcome-host">박종범의</span><h1 ref={heading}>브레인<span>서바이버</span></h1><div className="welcome-logo-shine" aria-hidden="true"/></div></div>
   <div className="welcome-ribbon"><span/> BRAIN SURVIVOR <span/></div><p className="welcome-tagline">오늘의 주인공은 우리 가족!</p></div>
  </div>
  <div className="welcome-action"><button ref={entry} type="button" className="welcome-enter" disabled={!ready} onClick={startOpening}><span className="welcome-button-glint" aria-hidden="true"/><span>{waiting?'오프닝 준비 중':'입장하기'}</span><ArrowRight size={22}/></button><div className="welcome-caption"><Trophy size={14}/> 함께 웃고, 함께 도전하는 시간</div></div>
  {playing&&<HeroOpening key={playId} getAudioTime={getIntroTime} voiceEnabled={audioEnabled} voiceVolume={voiceVolume} duckVoice={duckVoice} finish={()=>{stopRef.current();finishRef.current();}}/>}
  {ready&&audioEnabled&&welcomeMusicBlocked&&<button type="button" className="welcome-music-unlock" onClick={startWelcomeMusic}><Volume2 size={17}/> 배경음악 켜기</button>}
  {!ready&&<button type="button" className="cinema-skip hero-skip" onClick={skip}>건너뛰기 <span aria-hidden="true">»</span></button>}
 </section>;
}
