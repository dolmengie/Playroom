import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {ArrowRight, Sparkles, Trophy} from 'lucide-react';
import {Portrait} from './Character';
import {StoryFilm, FILM_DURATION} from './StoryFilm';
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
export const WELCOME_DURATION=FILM_DURATION;
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function WelcomeStage({enter}:{enter:()=>void}){
 const [ready,setReady]=useState(reduced),[playId,setPlayId]=useState(0);
 const stage=useRef<HTMLElement>(null),anchor=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null),entry=useRef<HTMLButtonElement>(null);
 useLayoutEffect(()=>{const el=stage.current,target=anchor.current,title=heading.current;if(!el||!target||!title)return;const measure=()=>{const a=el.getBoundingClientRect(),b=target.getBoundingClientRect();const x=b.left+b.width/2-a.left,y=b.top+b.height/2-a.top;const tx=b.left-a.left+target.clientLeft+title.offsetLeft+title.offsetWidth/2,ty=b.top-a.top+target.clientTop+title.offsetTop+title.offsetHeight/2;el.style.setProperty('--impact-x',x+'px');el.style.setProperty('--impact-y',y+'px');el.style.setProperty('--title-x',tx+'px');el.style.setProperty('--title-y',ty+'px');};measure();const ro=new ResizeObserver(measure);ro.observe(el);ro.observe(target);ro.observe(title);return()=>ro.disconnect();},[playId,ready]);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const stop=()=>{if(media.matches)setReady(true);};media.addEventListener('change',stop);return()=>media.removeEventListener('change',stop);},[]);
 const finish=()=>setReady(true);
 const skip=()=>{finish();requestAnimationFrame(()=>entry.current?.focus({preventScroll:true}));};
 const replay=()=>{if(reduced())return;setReady(false);setPlayId(n=>n+1);};
 return <section ref={stage} className={'welcome-stage cinema-stage story-stage'+(ready?' cinema-ready story-ready':' story-playing')} data-intro-phase={ready?'ready':'genesis'} aria-label="브레인 서바이버 시작 화면">
  <StageLights/><div className="welcome-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <header className="welcome-kicker"><span/><Sparkles size={15}/> 2026 FAMILY GAME SHOW <span/></header>
  <div className="welcome-composition">
   <div className="welcome-medallion" aria-hidden="true"><div className="medallion-back"/><div className="medallion-rim"/><div className="welcome-portrait"><Portrait face="neutral"/></div><span className="welcome-medal-star">✦</span></div>
   <div className="welcome-logo-wrap"><div className="welcome-logo-slot" ref={anchor}><div className="welcome-logo" role="group" aria-label="박종범의 브레인 서바이버"><span className="welcome-host">박종범의</span><h1 ref={heading}>브레인<span>서바이버</span></h1><div className="welcome-logo-shine" aria-hidden="true"/></div></div><div className="welcome-ribbon"><span/> BRAIN SURVIVOR <span/></div><p className="welcome-tagline">오늘의 주인공은 우리 가족!</p></div>
  </div>
  <div className="welcome-action"><button ref={entry} type="button" className="welcome-enter" disabled={!ready} onClick={enter}><span className="welcome-button-glint" aria-hidden="true"/><span>입장하기</span><ArrowRight size={22}/></button><div className="welcome-caption"><Trophy size={14}/> 함께 웃고, 함께 도전하는 시간</div></div>
  {!ready&&<StoryFilm key={playId} stage={stage} heading={heading} finish={finish}/>}
  {!ready?<button type="button" className="cinema-skip" onClick={skip}>건너뛰기 <span aria-hidden="true">»</span></button>:<button type="button" className="cinema-skip cinema-replay" onClick={replay} disabled={reduced()}>오프닝 다시 보기</button>}
 </section>;
}
