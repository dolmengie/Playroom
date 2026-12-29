import type {BrainGameId,BrainGameDefinition} from './brainGames';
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

// Old six-game rooms keep their curated plan. Random rooms store their own plan.
export const SIX_GAME_PLAN='six-v1' as const;
export const SIX_ROUNDS=[
 ['count-fish','missing-card','dance-dance','fart-count','target','night-visitor'],
 ['rice-thief','clock','stepping-stones','ringtone','sprint','watermelon-seeds'],
 ['spot-difference','number-combo','balloon-pop','shapes','picture-puzzle','xylophone'],
] as const;
export const RANDOM_GAME_PLAN='six-random-v1' as const;
export type RoundPlan=typeof SIX_GAME_PLAN|typeof RANDOM_GAME_PLAN;
export type RoundGames=readonly (readonly BrainGameId[])[];
export function isSixGamePlan(plan:unknown):plan is RoundPlan{return plan===SIX_GAME_PLAN||plan===RANDOM_GAME_PLAN;}
export function assignedRoundGames(plan:RoundPlan|undefined,stored?:RoundGames):RoundGames{
 return plan===SIX_GAME_PLAN?SIX_ROUNDS:plan===RANDOM_GAME_PLAN?stored??[]:[];
}
function shuffle<T>(items:readonly T[],random:()=>number):T[]{
 const result=[...items];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
// Shuffle each category independently, then distribute cyclically. Counts of
// each category differ by at most one and each of the three rounds gets six.
export function createRandomRoundGames(games:readonly BrainGameDefinition[],random:()=>number=Math.random):BrainGameId[][]{
 const categories=new Map<string,BrainGameId[]>();
 for(const game of games){const ids=categories.get(game.category)??[];ids.push(game.id);categories.set(game.category,ids);}
 const rounds:BrainGameId[][]=[[],[],[]];
 let cursor=0;
 for(const ids of shuffle([...categories.values()],random)){
  for(const id of shuffle(ids,random)){rounds[cursor%3].push(id);cursor++;}
 }
 // Keep category allocations intact. For four sequence tasks, choose a
 // feasible set of slots within each category (2 × 2 × 10 possibilities).
 const sequence=new Set<BrainGameId>(['number-combo','balloon-pop','stepping-stones','picture-puzzle']);
 const load=()=>rounds.map(row=>row.filter(id=>sequence.has(id)).length);
 if(load().some(n=>n<1||n>2)){
  const slots=rounds.flat(),indices=slots.map((_,i)=>i);
  const distribute=(groups:BrainGameId[][]):boolean=>{
   if(!groups.length){
    const counts=[0,0,0];
    slots.forEach((id,i)=>{if(sequence.has(id))counts[Math.floor(i/6)]++;});
    return counts.every(n=>n>=1&&n<=2);
   }
   const [ids,...rest]=groups;
   const places=shuffle(indices.filter(i=>ids.includes(slots[i])),random);
   const tasks=shuffle(ids.filter(id=>sequence.has(id)),random);
   const others=shuffle(ids.filter(id=>!sequence.has(id)),random);
   for(let mask=1;mask<1<<places.length;mask++){
    const chosen=places.filter((_,i)=>mask&(1<<i));
    if(chosen.length!==tasks.length)continue;
    let a=0,b=0;
    for(const i of places)slots[i]=chosen.includes(i)?tasks[a++]:others[b++];
    if(distribute(rest))return true;
   }
   return false;
  };
  const mixed=[...categories.values()].filter(ids=>ids.some(id=>sequence.has(id))&&ids.some(id=>!sequence.has(id)));
  if(slots.length===18&&mixed.every(ids=>ids.length<=5)&&distribute(mixed))
   return rounds.map((_,r)=>shuffle(slots.slice(r*6,r*6+6),random));
 }
 return rounds.map(ids=>shuffle(ids,random));
}
export function planAllowsGame(round:number,id:unknown,plan:RoundGames=SIX_ROUNDS){return plan[round]?.some(game=>game===id)??false;}
export function planRoundCounts(scored:readonly string[]=[],plan:RoundGames=SIX_ROUNDS):number[]{const keys=new Set(scored);return [0,1,2].map(r=>(plan[r]??[]).filter(id=>keys.has(id+':'+r)).length);}
export function planCanAdvance(current:number,next:unknown,scored:readonly string[]=[],plan:RoundGames=SIX_ROUNDS){return current<2&&next===current+1&&planRoundCounts(scored,plan)[current]===6;}
export function planCanFinish(current:number,scored:readonly string[]=[],plan:RoundGames=SIX_ROUNDS){return current===2&&planRoundCounts(scored,plan).every(n=>n===6);}

// Public summaries use numbered seats. Names are resolved in room details.
export function soloSeats(roster:readonly string[]){return roster.map((_,i)=>(i+1)+'번');}
export function validSoloSeat(roster:readonly string[],seats:readonly string[],seat:string,members:readonly string[]){
 const index=seats.indexOf(seat);
 return index>=0&&members.length===1&&members[0]===roster[index];
}
