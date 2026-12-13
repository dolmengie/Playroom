// Shared, deterministic result timeline. Empty seats do not trigger a failure cue.
export type ResultKind='correct'|'wrong'|'absent';
export type ResultStage='suspense'|'impact'|'wrong'|'win'|'done';
export type ResultSegment={stage:Exclude<ResultStage,'done'>;start:number;end:number};
export function resultKind(present:boolean,correct:boolean):ResultKind{return !present?'absent':correct?'correct':'wrong';}
export function resultPlan(hasWrong:boolean,hasCorrect:boolean):ResultSegment[]{
 const segments:ResultSegment[]=[{stage:'suspense',start:0,end:1000},{stage:'impact',start:1000,end:2000}];
 let time=2000;if(hasWrong){segments.push({stage:'wrong',start:time,end:time+2000});time+=2000;}
 if(hasCorrect)segments.push({stage:'win',start:time,end:time+3000});
 return segments;
}
export function resultAt(elapsed:number,hasWrong:boolean,hasCorrect:boolean){
 const plan=resultPlan(hasWrong,hasCorrect),time=Math.max(0,Number.isNaN(elapsed)?0:elapsed),segment=plan.find(s=>time<s.end);
 return {stage:segment?.stage||'done' as ResultStage,age:segment?time-segment.start:0,marks:time>=1000,active:!!segment,total:plan[plan.length-1].end};
}
export function resultLocalStart(serverStart:number|undefined,serverNow:number|undefined,received:number,scope:string,previous:{scope:string;local:number}|null){
 if(previous?.scope===scope)return previous;
 const elapsed=typeof serverStart==='number'&&Number.isFinite(serverStart)&&typeof serverNow==='number'&&Number.isFinite(serverNow)?Math.max(0,serverNow-serverStart):0;
 return {scope,local:received-elapsed};
}
export function resultEffect(kind:ResultKind,stage:ResultStage){return kind==='correct'&&['win','done'].includes(stage)?'win':kind==='wrong'&&['wrong','win','done'].includes(stage)?'wrong':'none';}
