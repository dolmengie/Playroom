import type {CSSProperties} from 'react';
import {ArrowRight, Sparkles, Trophy} from 'lucide-react';
import {Portrait} from './Character';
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
export function WelcomeStage({enter}:{enter:()=>void}){
 return <section className="welcome-stage" aria-label="브레인 서바이버 시작 화면">
  <StageLights/>
  <div className="welcome-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <header className="welcome-kicker"><span/><Sparkles size={15}/> 2026 FAMILY GAME SHOW <span/></header>
  <div className="welcome-composition">
   <div className="welcome-medallion" aria-hidden="true"><div className="medallion-back"/><div className="medallion-rim"/><div className="welcome-portrait"><Portrait face="smile"/></div><span className="welcome-medal-star">✦</span></div>
   <div className="welcome-logo-wrap"><div className="welcome-logo" role="group" aria-label="박종범의 브레인 서바이버"><span className="welcome-host">박종범의</span><h1>브레인<span>서바이버</span></h1><div className="welcome-logo-shine" aria-hidden="true"/></div>
   <div className="welcome-ribbon"><span/> BRAIN SURVIVOR <span/></div></div>
   <p className="welcome-tagline">오늘의 주인공은 우리 가족!</p>
  </div>
  <div className="welcome-action"><button type="button" className="welcome-enter" onClick={enter}><span className="welcome-button-glint" aria-hidden="true"/><span>입장하기</span><ArrowRight size={22}/></button><div className="welcome-caption"><Trophy size={14}/> 함께 웃고, 함께 도전하는 시간</div></div>
 </section>;
}
