// Shared, deterministic result timeline. Empty seats do not trigger a failure cue.
// Measured cymbal attack at 2.46s of the trimmed recording.
export const RESULT_DRUM_MS=2460;
export const RESULT_DRUM_END_MS=7855;
export type ResultKind='correct'|'wrong'|'absent';
export type ResultStage='suspense'|'impact'|'wrong'|'win'|'done';
export type ResultSegment={stage:Exclude<ResultStage,'done'>;start:number;end:number};
export function resultKind(present:boolean,correct:boolean):ResultKind{return !present?'absent':correct?'correct':'wrong';}
export function resultPlan(hasWrong:boolean,hasCorrect:boolean):ResultSegment[]{
 const segments:ResultSegment[]=[{stage:'suspense',start:0,end:RESULT_DRUM_MS},{stage:'impact',start:RESULT_DRUM_MS,end:RESULT_DRUM_MS+1000}];
 let time=RESULT_DRUM_MS+1000;if(hasWrong){segments.push({stage:'wrong',start:time,end:time+2000});time+=2000;}
 if(hasCorrect)segments.push({stage:'win',start:time,end:time+3000});
 return segments;
}
export function resultAt(elapsed:number,hasWrong:boolean,hasCorrect:boolean){
 const plan=resultPlan(hasWrong,hasCorrect),time=Math.max(0,Number.isNaN(elapsed)?0:elapsed),segment=plan.find(s=>time<s.end);
 const drumActive=time<RESULT_DRUM_END_MS;return {stage:segment?.stage||'done' as ResultStage,age:segment?time-segment.start:0,marks:time>=RESULT_DRUM_MS,drumActive,active:!!segment||drumActive,total:Math.max(plan[plan.length-1].end,RESULT_DRUM_END_MS)};
}
export function resultLocalStart(serverStart:number|undefined,serverNow:number|undefined,received:number,scope:string,previous:{scope:string;local:number}|null){
 if(previous?.scope===scope)return previous;
 const elapsed=typeof serverStart==='number'&&Number.isFinite(serverStart)&&typeof serverNow==='number'&&Number.isFinite(serverNow)?Math.max(0,serverNow-serverStart):0;
 return {scope,local:received-elapsed};
}
export function resultEffect(kind:ResultKind,stage:ResultStage){return kind==='correct'&&['win','done'].includes(stage)?'win':kind==='wrong'&&['wrong','win','done'].includes(stage)?'wrong':'none';}

// Cue selection follows the visual phase; settled results never replay a fanfare.
export function resultCueFor(phase:string|undefined,stage:ResultStage){
 if(phase==='TEAM_REVEAL')return 'teamReveal' as const;
 if(phase!=='TEAM_CONFIRMED')return null;
 switch(stage){case 'suspense':return 'resultDrum' as const;case 'impact':return null; /* The original cymbal is the reveal hit. */ case 'wrong':return 'resultWrong' as const;case 'win':return 'resultWin' as const;default:return null;}
}
