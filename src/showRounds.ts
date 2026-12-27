import {RESULT_DRUM_MS} from './resultTimeline.ts';

/** Shared show rules; legacy rooms retain their original per-game format. */
export const SHOW_ROUND_FORMAT='show-rounds' as const;
export const LEGACY_ROUND_POINTS=100;
export const SHOW_POINTS=[{correct:30,wrong:-20},{correct:50,wrong:-30},{correct:100,wrong:-100}] as const;
// Final ranking appears at the original recording's single cymbal attack.
export const FINAL_DRUM_MS=RESULT_DRUM_MS;
export type Finale='camera'|'drum'|'ranked';
export type RankedTeam={teamId:string;teamName:string;score:number;rank:number};
export function scoreDelta(round:number,correct:boolean){const rule=SHOW_POINTS[round];if(!rule)throw Error('Invalid show round');return correct?rule.correct:rule.wrong;}
export function canSetRound(current:number,next:unknown):next is number{return typeof next==='number'&&Number.isInteger(next)&&next>=current&&next<=2;}
export function scoreHidden(show:boolean,round:number,finale?:Finale){return show&&(finale==='camera'||finale==='drum'||round===2&&finale!=='ranked');}
export function rankTeams(teams:readonly Omit<RankedTeam,'rank'>[]):RankedTeam[]{return [...teams].sort((a,b)=>b.score-a.score||a.teamName.localeCompare(b.teamName)||a.teamId.localeCompare(b.teamId)).map((p,i,sorted)=>({...p,rank:sorted.findIndex(t=>t.score===p.score)+1}));}

/** Use authoritative competition rank, never display order. */
export function finalMedal(rank:number){
 switch(rank){
  case 1:return {kind:'gold',label:'금메달'} as const;
  case 2:return {kind:'silver',label:'은메달'} as const;
  case 3:return {kind:'bronze',label:'동메달'} as const;
  default:return undefined;
 }
}

/** Scores are booked when answering ends, but the board publishes them with the O/X reveal. */
export function announcementScore(score:number,show:boolean,round:number,result:{eligible?:boolean;choice:number|null;correct:boolean}|undefined,pending:boolean){
 if(!pending||!result)return score;
 if(show)return result.eligible===true||result.choice!==null?score-scoreDelta(round,result.correct):score;
 return result.correct?score-LEGACY_ROUND_POINTS:score;
}

// New rooms use a versioned, curated plan. Each game appears once; each round
// mixes visual, memory, reasoning, listening and/or physical challenges.
export const SIX_GAME_PLAN='six-v1' as const;
export const SIX_ROUNDS=[
 ['count-fish','missing-card','dance-dance','fart-count','target','night-visitor'],
 ['rice-thief','clock','stepping-stones','ringtone','sprint','watermelon-seeds'],
 ['spot-difference','number-combo','balloon-pop','shapes','picture-puzzle','xylophone'],
] as const;
export function planAllowsGame(round:number,id:unknown){return SIX_ROUNDS[round]?.some(game=>game===id)??false;}
export function planRoundCounts(scored:readonly string[]=[]):number[]{const keys=new Set(scored);return SIX_ROUNDS.map((ids,r)=>ids.filter(id=>keys.has(id+':'+r)).length);}
export function planCanAdvance(current:number,next:unknown,scored:readonly string[]=[]){return current<2&&next===current+1&&planRoundCounts(scored)[current]===6;}
export function planCanFinish(current:number,scored:readonly string[]=[]){return current===2&&planRoundCounts(scored).every(n=>n===6);}
