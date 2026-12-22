/** Shared show rules; legacy rooms retain their original per-game format. */
export const SHOW_ROUND_FORMAT='show-rounds' as const;
export const SHOW_POINTS=[{correct:30,wrong:-20},{correct:50,wrong:-30},{correct:100,wrong:-100}] as const;
export const FINAL_DRUM_MS=7380;
export type Finale='camera'|'drum'|'ranked';
export type RankedTeam={teamId:string;teamName:string;score:number;rank:number};
export function scoreDelta(round:number,correct:boolean){const rule=SHOW_POINTS[round];if(!rule)throw Error('Invalid show round');return correct?rule.correct:rule.wrong;}
export function canSetRound(current:number,next:unknown):next is number{return typeof next==='number'&&Number.isInteger(next)&&next>=current&&next<=2;}
export function scoreHidden(show:boolean,round:number,finale?:Finale){return show&&(finale==='camera'||finale==='drum'||round===2&&finale!=='ranked');}
export function rankTeams(teams:readonly Omit<RankedTeam,'rank'>[]):RankedTeam[]{return [...teams].sort((a,b)=>b.score-a.score||a.teamName.localeCompare(b.teamName)||a.teamId.localeCompare(b.teamId)).map((p,i,sorted)=>({...p,rank:sorted.findIndex(t=>t.score===p.score)+1}));}

/** Repeat just the pre-impact roll twice; the original cymbal and tail occur once. */
export function extendFinalDrumChannel(input:Float32Array,sampleRate:number){
 const segment=Math.round(sampleRate*FINAL_DRUM_MS/3000);
 if(segment<=0||segment>=input.length)throw Error('Invalid drum recording');
 const output=new Float32Array(input.length+segment*2);
 output.set(input.subarray(0,segment),0);output.set(input.subarray(0,segment),segment);output.set(input,segment*2);
 const fade=Math.min(Math.round(sampleRate*.008),Math.floor(segment/2));
 for(const boundary of [segment,segment*2])for(let i=0;i<fade;i++){output[boundary-fade+i]*=(fade-i)/fade;output[boundary+i]*=i/fade;}
 return output;
}
