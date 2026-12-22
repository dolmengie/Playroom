import type {CSSProperties} from 'react';
import type {ResultKind,ResultStage} from './resultTimeline';
import {resultEffect} from './resultTimeline';
export function ResultEffects({kind,stage,points}:{kind:ResultKind;stage:ResultStage;points?:number}){
 const fx=resultEffect(kind,stage);
 if(fx==='none')return null;
 return <div className={'result-fx result-fx-'+fx} aria-hidden="true">
  {fx==='win'?<><div className="result-golden-ring"/><div className="result-spark-burst"/>{Array.from({length:18},(_,i)=><i className="result-confetti" key={i} style={{'--x':(i*37%97)+'%','--delay':(i%6)*.12+'s','--turn':(i%2?1:-1)*(180+i*31)+'deg','--color':['#ffe180','#f8fafc','#82f6c2','#7bb7ff','#ffa3ca'][i%5]} as CSSProperties}/>)}{stage==='win'&&<b className="result-score-rise">+{points??100}점</b>}</>:<><div className="result-rain-cloud"><svg viewBox="0 0 120 44"><path d="M20 36C3 36 2 15 19 12 23 1 40 -2 49 9 61 -5 82 1 86 13 106 7 122 20 113 32 108 38 96 39 84 37Z" fill="#6f8095" stroke="#d0dae5" strokeWidth="2"/></svg></div>{Array.from({length:12},(_,i)=><i className="result-rain" key={i} style={{'--x':(i*23%98)+'%','--delay':(i%5)*.10+'s'} as CSSProperties}/>) }{stage==='wrong'&&points!==undefined&&<b className="result-score-rise result-score-loss">{points}점</b>}</>}
 </div>;
}

