// Shared timing: the server's INTRO deadline includes both title cards.
export const BRIEFING_SECONDS=13;
export const EXPLAIN_SLATE_SECONDS=1.2;
export const START_SLATE_SECONDS=1.3;
export function briefingSeconds(round:number){return round===0?BRIEFING_SECONDS:START_SLATE_SECONDS;}
export function briefingAt(total:number,remaining:number){
 const elapsed=Math.max(0,Math.min(total,total-remaining));
 const demoDuration=Math.max(0,total-EXPLAIN_SLATE_SECONDS-START_SLATE_SECONDS);
 const stage:'explain'|'demo'|'start'=total<=START_SLATE_SECONDS?'start':elapsed<EXPLAIN_SLATE_SECONDS?'explain':elapsed>=total-START_SLATE_SECONDS?'start':'demo';
 return {stage,demoDuration,demoElapsed:Math.max(0,Math.min(demoDuration,elapsed-EXPLAIN_SLATE_SECONDS)),demoRemaining:Math.max(0,total-START_SLATE_SECONDS-elapsed),elapsed};
}
