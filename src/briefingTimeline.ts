// Shared timing: the server's INTRO deadline includes both title cards.
export const EXPLAIN_SLATE_SECONDS=3;
export const START_SLATE_SECONDS=5;
export const DEMO_SECONDS=10.5;
export const BRIEFING_SECONDS=EXPLAIN_SLATE_SECONDS+DEMO_SECONDS+START_SLATE_SECONDS;
export function briefingSeconds(round:number,fullBriefing=false){return round===0||fullBriefing?BRIEFING_SECONDS:START_SLATE_SECONDS;}
export function briefingAt(total:number,remaining:number){
 const elapsed=Math.max(0,Math.min(total,total-remaining));
 const demoDuration=Math.max(0,total-EXPLAIN_SLATE_SECONDS-START_SLATE_SECONDS);
 const stage:'explain'|'demo'|'start'=total<=START_SLATE_SECONDS?'start':elapsed<EXPLAIN_SLATE_SECONDS?'explain':elapsed>=total-START_SLATE_SECONDS?'start':'demo';
 const countdown=stage==='start'?Math.max(1,Math.min(START_SLATE_SECONDS,Math.ceil(remaining))):0;
 return {stage,countdown,demoDuration,demoElapsed:Math.max(0,Math.min(demoDuration,elapsed-EXPLAIN_SLATE_SECONDS)),demoRemaining:Math.max(0,total-START_SLATE_SECONDS-elapsed),elapsed};
}
