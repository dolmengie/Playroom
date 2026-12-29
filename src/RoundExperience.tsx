import { useId, useEffect, useRef } from 'react';
import type {ReactNode} from 'react';
import {tutorialFor} from './tutorialExamples';
import {gameUx} from './gameUx';
import {balloonEvents} from './roundDesign';
import { GameMascot } from './Character';
import { GameBackdrop } from './GamePresentation';
import {BookOpen} from 'lucide-react';

export function GamePhaseSlate({stage,title,round,total,paused,countdown}:{stage:'explain'|'start';title:string;round:number;total:number;paused:boolean;countdown:number}){
 const explain=stage==='explain';return <section className={'game-phase-slate phase-slate-'+stage} data-briefing-stage={stage} role="status" aria-label={explain?'게임 설명':'게임 시작'}><div className="phase-slate-rays" aria-hidden="true"/><div className="phase-slate-body"><span className="phase-slate-round">ROUND {round+1} / {total}{!explain?' · '+(['기본','도전','고난도'][round]||'도전'):''}</span>{explain&&<div className="phase-slate-icon"><BookOpen/></div>}<h2>{explain?'게임 설명':'게임 시작'}</h2>{!explain&&<div className="phase-slate-countdown" role="timer" aria-label={countdown+'초 후 시작'}><span key={countdown} className="phase-countdown-number"><span className="phase-countdown-glyph" aria-hidden="true">{countdown}</span></span></div>}{!explain&&<p className="phase-slate-ready">준비해주세요</p>}{explain&&<p>{title}</p>}{paused&&<strong>일시정지</strong>}</div></section>;
}
export function RoundIntro({title,instruction,round,total,seconds,paused,gameId,prompt,demo,showAnswer,showRoundRule=false}:{title:string;instruction:string;round:number;total:number;seconds:number;paused:boolean;gameId:string;prompt?:string;demo?:ReactNode;showAnswer?:boolean;showRoundRule?:boolean}){
 const sample=tutorialFor(gameId,round);
 return <section className="round-intro tutorial-intro stage-led-tutorial" data-briefing-stage="demo" data-game-id={gameId} aria-label="게임 설명 예시">{!demo&&<GameBackdrop id={gameId}/>}<header className="tutorial-heading"><span className="round-intro-kicker">{title} · {showAnswer?'연습 정답':'연습 문제'}</span><h2>{sample?.question||prompt||title}</h2></header><div className="tutorial-copy stage-teaching-band" data-example-revealed={!!showAnswer}><strong className="tutorial-example-answer" data-example-revealed={!!showAnswer}>{showAnswer?'정답: '+sample?.answer:sample?.action||instruction}</strong>{showAnswer&&<span className="tutorial-input-guide">실제 게임에서는 {gameUx(gameId)[1]}</span>}{showRoundRule&&instruction&&<span className="tutorial-round-rule">실제 문제: {instruction}</span>}{paused&&<b className="tutorial-paused">일시정지</b>}</div><div className="round-intro-visual tutorial-visual">{demo||<GameMascot id={gameId} phase="INTRO" seconds={seconds} round={round}/>}</div></section>;
}
export function BalloonAnswerPad({value,onChange,length,min=1,max,unique=true,numeric=false,disabled}:{value:string;onChange:(s:string)=>void;length:number;min?:number;max:number;unique?:boolean;numeric?:boolean;disabled:boolean}){
 return <div className="balloon-answer-pad" data-input-mode={numeric?'numeric':'sequence'} role="group" aria-label={numeric?'숫자 답변 키패드':'순서 답변 키패드'}><div className="balloon-answer-slots" data-long={!numeric&&length>10} aria-label="입력한 답변">{Array.from({length:numeric?Math.max(1,value.length):length},(_,i)=><span key={i} data-filled={!!value[i]} aria-current={!numeric&&!disabled&&i===value.length?'step':undefined}>{value[i]||'·'}</span>)}</div><div className="balloon-answer-keys">{Array.from({length:max-min+1},(_,i)=>String(i+min)).map(n=><button type="button" key={n} className="balloon-answer-key" disabled={disabled||(unique&&value.includes(n))||value.length>=length} onClick={()=>onChange(value+n)}>{n}</button>)}<button type="button" className="balloon-answer-key erase" disabled={disabled||!value} onClick={()=>onChange(value.slice(0,-1))} aria-label="마지막 번호 지우기">⌫</button></div></div>;
}
const hues=['#e85969','#347fbe','#e3a33b','#398b65','#845ab4','#de7350','#338eaa','#b65f91','#7a913d'];
export function BalloonArena({recall=false,count,order,elapsed,duration,reveal,onPop}:{recall?:boolean;count:number;order:number[];elapsed:number;duration:number;reveal:boolean;onPop?:()=>void}){
 const uid=useId().replace(/:/g,'_');
 const events=balloonEvents(count,order,duration);
 const poppedCount=events.filter(e=>e.kind==='pop'&&elapsed>=e.at).length;const previous=useRef(poppedCount);const callback=useRef(onPop);callback.current=onPop;useEffect(()=>{if(!reveal&&poppedCount>previous.current)callback.current?.();previous.current=poppedCount;},[poppedCount,reveal]);
 const cols=count===6?3:count===8?4:3,rows=Math.ceil(count/cols),width=cols*140,height=rows*132;
 return <svg className="gs-wide-svg balloon-arena" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={reveal?'풍선 터진 순서 공개':'번호 풍선 상영'}>
 <defs>{hues.map((color,i)=><radialGradient key={i} id={uid+i} cx="33%" cy="23%" r="82%"><stop stopColor="#fff" stopOpacity=".82"/><stop offset=".30" stopColor={color}/><stop offset="1" stopColor={color} stopOpacity=".72"/></radialGradient>)}</defs>
 {!reveal&&recall&&events.every(e=>elapsed>=e.at+(e.kind==='pop'?.52:.95))&&
  <g className="balloon-recall" transform={`translate(${width/2} ${height/2})`}>
   <rect x="-170" y="-51" width="340" height="102" rx="26" fill="#fff8e8" stroke="#e7af61" strokeWidth="3"/>
   <text textAnchor="middle" y="-11" fill="#a24130" fontSize="18" fontWeight="800">풍선 제시 끝</text>
   <text textAnchor="middle" y="25" fill="#164b44" fontSize="25" fontWeight="900">터진 순서를 떠올려요</text>
  </g>}
 {Array.from({length:count},(_,i)=>{const n=i+1,k=order.indexOf(n),event=events.find(e=>e.n===n),age=event?elapsed-event.at:-1,popped=event?.kind==='pop'&&age>=0,flying=event?.kind==='fly'&&age>=0,flight=Math.max(0,age)/.95;const x=(i%cols)*140+70,y=Math.floor(i/cols)*132+61;const color=hues[i];const t=Math.max(0,Math.min(1,age/.52));return <g key={n} transform={`translate(${x} ${y})`} data-balloon={n} data-popped={popped} data-escaped={!!flying}>
 {(reveal||(!popped&&(!flying||flight<1)))&&<g opacity={reveal&&k<0?.42:flying?Math.max(0,1-flight**3):1} transform={`translate(${!reveal&&flying?Math.sin(flight*3)*18:0} ${reveal?0:flying?-flight*(y+95):Math.sin(elapsed*2+i)*3})`}><path d="M0 44Q-12 55 0 65T-4 74" stroke="#5b7180" strokeWidth="2" fill="none"/><ellipse rx="41" ry="46" fill={`url(#${uid+i})`} stroke={color} strokeWidth="1.5"/><path d="M0 43l-5 9h10Z" fill={color}/><ellipse cx="-19" cy="-20" rx="8" ry="13" fill="white" opacity=".38" transform="rotate(22 -19 -20)"/><text y="9" textAnchor="middle" fontSize="29" fontWeight="900" fill="#fff" stroke="#253749" strokeWidth="3.2" strokeLinejoin="round" paintOrder="stroke">{n}</text></g>}
 {!reveal&&popped&&age<.52&&<g opacity={1-t}>{Array.from({length:12},(_,j)=>{const angle=j*Math.PI/6,r=22+54*t;return <path key={j} d={`M${Math.cos(angle)*r} ${Math.sin(angle)*r}l${Math.cos(angle)*12} ${Math.sin(angle)*12}`} stroke={j%2?color:'#ffdc72'} strokeWidth="5" strokeLinecap="round"/>})}<g className="balloon-confetti" transform={'rotate('+t*22+')'}>{[0,72,144,216,288].map((a,i)=><path key={a} transform={'rotate('+a+')'} d={'M0 '+(-21-t*37)+'l-4 -5 4 -9 4 9Z'} fill={i%2?'#fff5bd':color}/>)}</g><circle r={18+t*43} fill="none" stroke={color} strokeWidth="4"/></g>}
 {reveal&&k<0&&<g transform="translate(0 52)"><rect x="-33" y="-10" width="66" height="20" rx="8" fill="#fdf8e8"/><text y="0" dominantBaseline="central" textAnchor="middle" fontSize="12" fontWeight="900" fill="#31594c">날아감 ↑</text></g>}
 {reveal&&k>=0&&<g transform="translate(38 -38)"><circle r="17" fill="#173c32" stroke="#fff" strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff">{k+1}</text></g>}
 </g>})}</svg>;
}
