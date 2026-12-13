import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {ArrowRight, Sparkles, Trophy} from 'lucide-react';
import {Character,Portrait} from './Character';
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
export const WELCOME_DURATION=8200;
type IntroPhase='arrive'|'greet'|'bow'|'present'|'run'|'jump'|'impact'|'title'|'settle'|'reveal'|'ready';
const timeline:readonly [number,IntroPhase][]=[[1100,'greet'],[2250,'bow'],[3750,'present'],[4500,'run'],[5150,'jump'],[5600,'impact'],[5800,'title'],[6850,'settle'],[7250,'reveal'],[WELCOME_DURATION,'ready']];
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const confetti=Array.from({length:48},(_,i)=>({angle:i*137.508,dist:110+(i*47)%240,delay:(i%4)*.025,spin:(i%2?1:-1)*(110+i*13),color:['#fff0bd','#ffd17a','#ed9a47','#f9ebd0','#ee8271'][i%5]}));
function CinematicActor({phase}:{phase:IntroPhase}){
 const motion=phase==='arrive'?'walk':phase==='run'?'run':phase==='jump'?'jump':phase==='bow'?'formal-bow':phase==='present'?'present':phase==='greet'?'greet':'idle';
 return <div className="cinema-actor" data-motion={motion} aria-hidden="true"><div className="cinema-actor-shadow"/><div className="cinema-actor-body"><Character face="smile" costume="tuxedo" motion={motion} smoothTransitions once={motion==='formal-bow'||motion==='present'||motion==='jump'} speed={motion==='run'?1.45:motion==='jump'?2.4:motion==='greet'?.88:1} direction={1}/></div><div className="cinema-speed-lines"><i/><i/><i/></div></div>;
}
function ImpactEffects(){
 return <div className="cinema-effects" aria-hidden="true">
  <div className="cinema-bloom"/><div className="cinema-flare"/><div className="cinema-lens-ghosts"><i/><i/><i/></div><div className="cinema-shock-ring"/><div className="cinema-shock-ring second"/>
  <div className="cinema-rays">{Array.from({length:20},(_,i)=><i key={i} style={{'--angle':i*18+'deg'} as CSSProperties}/>)}</div>
  <div className="cinema-confetti">{confetti.map((q,i)=><i key={i} style={{'--angle':q.angle+'deg','--dist':q.dist+'px','--delay':q.delay+'s','--spin':q.spin+'deg','--color':q.color} as CSSProperties}/>)}</div>
  <div className="cinema-starburst">✦</div><div className="cinema-final-sparks">{Array.from({length:12},(_,i)=><i key={i} style={{'--angle':i*30+'deg','--delay':(i%4)*.05+'s'} as CSSProperties}>✦</i>)}</div>
 </div>;
}
export function WelcomeStage({enter}:{enter:()=>void}){
 const [phase,setPhase]=useState<IntroPhase>(()=>reduced()?'ready':'arrive');
 const [playId,setPlayId]=useState(0);
 const stage=useRef<HTMLElement>(null),anchor=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null),entry=useRef<HTMLButtonElement>(null);
 const ready=phase==='ready';
 useLayoutEffect(()=>{const el=stage.current,target=anchor.current,title=heading.current;if(!el||!target||!title)return;
 const measure=()=>{const a=el.getBoundingClientRect(),b=target.getBoundingClientRect();const x=b.left+b.width/2-a.left,y=b.top+b.height/2-a.top;const tx=b.left-a.left+target.clientLeft+title.offsetLeft+title.offsetWidth/2,ty=b.top-a.top+target.clientTop+title.offsetTop+title.offsetHeight/2;el.style.setProperty('--impact-x',x+'px');el.style.setProperty('--impact-y',y+'px');el.style.setProperty('--greet-x',(a.width*.5-x)+'px');el.style.setProperty('--greet-y',(a.height*.43-y)+'px');el.style.setProperty('--title-x',tx+'px');el.style.setProperty('--title-y',ty+'px');el.style.setProperty('--title-dx',(a.width/2-tx)+'px');el.style.setProperty('--title-dy',(a.height/2-ty)+'px');el.style.setProperty('--title-w',title.offsetWidth+'px');el.style.setProperty('--title-h',title.offsetHeight+'px');el.style.setProperty('--title-font',getComputedStyle(title).fontSize);el.style.setProperty('--title-cover',String(Math.max(1.05,Math.min(a.width*.95/Math.max(1,title.offsetWidth),a.height*.88/Math.max(1,title.offsetHeight)))));};
 measure();const ro=new ResizeObserver(measure);ro.observe(el);ro.observe(target);ro.observe(title);return()=>ro.disconnect();},[playId]);
 useEffect(()=>{if(ready)return;const media=window.matchMedia('(prefers-reduced-motion: reduce)');const stop=()=>{if(media.matches)setPhase('ready');};media.addEventListener('change',stop);return()=>media.removeEventListener('change',stop);},[ready]);
 useEffect(()=>{if(reduced()){setPhase('ready');return;}const timers=timeline.map(([ms,next])=>window.setTimeout(()=>setPhase(prev=>prev==='ready'?'ready':next),ms));return()=>timers.forEach(window.clearTimeout);},[playId]);
 const skip=()=>{setPhase('ready');window.requestAnimationFrame(()=>entry.current?.focus({preventScroll:true}));};
 const replay=()=>{if(reduced())return;setPhase('arrive');setPlayId(n=>n+1);};
 return <section ref={stage} className={'welcome-stage cinema-stage'+(ready?' cinema-ready':' cinema-playing')} data-intro-phase={phase} aria-label="브레인 서바이버 시작 화면">
  <StageLights/>
  <div className="welcome-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <header className="welcome-kicker"><span/><Sparkles size={15}/> 2026 FAMILY GAME SHOW <span/></header>
  <div className="welcome-composition">
   <div className="welcome-medallion" aria-hidden="true"><div className="medallion-back"/><div className="medallion-rim"/><div className="welcome-portrait"><Portrait face="smile"/></div><span className="welcome-medal-star">✦</span></div>
   <div className="welcome-logo-wrap"><div className="welcome-logo-slot" ref={anchor}><div className="welcome-logo" role="group" aria-label="박종범의 브레인 서바이버"><span className="welcome-host">박종범의</span><h1 ref={heading}>브레인<span>서바이버</span></h1><div className="welcome-logo-shine" aria-hidden="true"/></div></div>
   <div className="welcome-ribbon"><span/> BRAIN SURVIVOR <span/></div></div>
   <p className="welcome-tagline">오늘의 주인공은 우리 가족!</p>
  </div>
  <div className="welcome-action"><button ref={entry} type="button" className="welcome-enter" disabled={!ready} onClick={enter}><span className="welcome-button-glint" aria-hidden="true"/><span>입장하기</span><ArrowRight size={22}/></button><div className="welcome-caption"><Trophy size={14}/> 함께 웃고, 함께 도전하는 시간</div></div>
  {!ready&&<div className="cinema-animation" key={playId} aria-hidden="true"><div className="cinema-proscenium"/><div className="cinema-light-rig"><i/><i/><i/><i/></div><div className="cinema-host-spot"/><div className="cinema-stage-podium"/><CinematicActor phase={phase}/><div className="cinema-greeting">환영합니다!<small>오늘의 진행자 박종범입니다</small></div><div className="cinema-host-caption">SHOW TIME <span>✦</span> 시작합니다!</div><ImpactEffects/><div className="cinema-flying-title">브레인<span>서바이버</span></div></div>}
  {!ready?<button type="button" className="cinema-skip" onClick={skip}>건너뛰기 <span aria-hidden="true">»</span></button>:<button type="button" className="cinema-skip cinema-replay" onClick={replay} disabled={reduced()}>오프닝 다시 보기</button>}
 </section>;
}
