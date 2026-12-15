import type {SceneData} from './roundDesign';
import {melonSeeds} from './sceneGeometry';
import {audioPlan,QUIZ_AUDIO_START_DELAY,FART_TONE_DURATION} from './quizAudio';

export type CountProofStep={index:number;at:number;value:number};
export type CountProofPlan={steps:CountProofStep[];duration:number;unit:string;label:string};
export type CountProofFrame={marks:ReadonlyMap<number,number>;current:number;total:number;checked:number;complete:boolean;unit:string;label:string};
const visualPlan=(indices:number[],unit:string,label:string,interval:number,values?:number[]):CountProofPlan=>({
 steps:indices.map((index,i)=>({index,at:.35+i*interval,value:values?.[index]??1})),duration:.35+indices.length*interval+.30,unit,label
});
// Every marker follows the same index and eligibility rule as the original question.
// Count only actual answers, not decorative or excluded objects.
export function countProofPlan(id:string,round:number,scene?:SceneData):CountProofPlan|null{
 if(!scene)return null;
 const t=scene.tokens||[],n=scene.numbers||[];
 switch(id){
  case 'count-fish':return visualPlan(t.flatMap((v,i)=>round===0||v===(round===1?'blue':'puffer')?[i]:[]),'마리',['전체 물고기','파란 물고기','복어'][round]||'물고기',.48);
  case 'watermelon-seeds':return visualPlan(melonSeeds(n[0]||0,n[1]||0).map((v,i)=>({...v,index:i})).filter(v=>v.black).sort((a,b)=>a.y-b.y||a.x-b.x).map(v=>v.index),'개','검은 수박씨',.48);
  case 'spot-difference':return visualPlan(t.flatMap((v,i)=>scene.other?.[i]!==undefined&&v!==scene.other[i]?[i]:[]),'개','달라진 물건',.62);
  case 'target':return visualPlan(n.map((_,i)=>i),'점','화살 점수 합계',.65,n);
  case 'fart-count':{
   const notes=scene.audio||[],plan=audioPlan(id,notes),step=plan.steps[0];
   // Wait until each original fart/silence slot has finished before marking.
   // The following short check effect cannot mask the quiz recording.
   return {steps:notes.map((hz,index)=>({index,at:QUIZ_AUDIO_START_DELAY+step.start+index*step.interval+FART_TONE_DURATION,value:hz?1:0})),duration:plan.duration+QUIZ_AUDIO_START_DELAY+.05,unit:'번',label:'실제로 난 소리'};
  }
  default:return null;
 }
}
export function countProofFrame(plan:CountProofPlan,elapsed:number):CountProofFrame{
 const time=Number.isNaN(elapsed)?0:Math.max(0,elapsed);
 const marks=new Map<number,number>();let current=-1,total=0,checked=0;
 for(const step of plan.steps){if(time<step.at)break;total+=step.value;if(step.value>0)checked++;marks.set(step.index,step.value?total:0);current=step.index;}
 return {marks,current,total,checked,complete:time>=plan.duration,unit:plan.unit,label:plan.label};
}


// The cursor records *observed* slots, even during mute, pause or visibility
// changes. It is reset by a different round token, never by a re-render.
// Silent slots are displayed but intentionally make no check sound.
export type CountCueCursor={scope:string;seen:number};
export function advanceCountCue(cursor:CountCueCursor,scope:string,plan:CountProofPlan|null,observed:number,active:boolean){
 const previous=cursor.scope===scope?cursor.seen:0;
 const seen=scope&&plan?Math.max(previous,Math.min(plan.steps.length,Math.max(0,observed))):0;
 const play=!!(scope&&plan&&active&&seen>previous&&plan.steps[seen-1]?.value>0);
 return {cursor:{scope,seen},play};
}
