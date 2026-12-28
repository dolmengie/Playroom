// Shared deterministic stage motion, independent of browser frame rate.
export const unit=(v:number)=>Math.max(0,Math.min(1,v));
export const soft=(v:number)=>{const t=unit(v);return t*t*(3-2*t);};
export function swapMotion(slot:number,dest:number,progress:number,front:boolean){
 const p=unit(progress),travel=soft((p-.08)/.84),cross=Math.sin(Math.PI*travel),distance=Math.abs(dest-slot);
 return {x:slot+(dest-slot)*travel,lane:(front?1:-1)*cross*(distance>1?5:3.5),scale:1+(front?.035:-.045)*cross,direction:dest<slot?-1:1,progress:unit((p-.04)/.92)};
}
export function raceMotion(elapsed:number,duration:number,end:number,lane?:number){
 const q=unit(elapsed/Math.max(1,duration*.73));
 // Give each lane its own start and finish pace without changing the final reading.
 const pace=q+(lane===undefined?0:[.46,-.36,.08][lane]??0)*q*(1-q),travel=soft(pace);
 return {position:end*travel,running:q>.015&&q<.99,progress:((elapsed*1.6)%1+1)%1};
}
// Scale the whole balloon timeline, including pop and escape animations.
export const balloonElapsed=(round:number,elapsed:number)=>elapsed*(round===2?1.5:1);
// Rotate the entire dial; round 2 comes to rest upright for the final three seconds.
export function clockRotation(round:number,elapsed:number,duration:number){
 if(round===0)return 0;
 const travel=Math.max(0,duration-(round===1?3:0));
 const offset=round===1?-(travel*90)%360:0;
 return offset+Math.min(travel,Math.max(0,elapsed))*90;
}
export function performanceBeat(elapsed:number,duration:number,count:number){
 const span=duration/Math.max(1,count),index=Math.max(0,Math.min(count-1,Math.floor(elapsed/Math.max(.01,span)))),p=unit((elapsed-index*span)/Math.max(.01,span));
 return {index,progress:unit((p-.06)/.83),active:p>=.06&&p<.9};
}

// Compute identity at every instant from the same timed swaps used by scoring.
// Simultaneous swaps must use disjoint endpoints; finish all moves before reusing a slot.
export function riceFrame(count:number,swaps:[number,number][],windows:[number,number][],elapsed:number){
 const slots=Array.from({length:count},(_,i)=>i),active:{pair:[number,number];progress:number;index:number}[]=[];
 for(let i=0;i<swaps.length;i++){const [a,b]=swaps[i],[start,end]=windows[i];if(elapsed>=end){[slots[a],slots[b]]=[slots[b],slots[a]];}else if(elapsed>=start){active.push({pair:[a,b],progress:unit((elapsed-start)/Math.max(.001,end-start)),index:i});}}
 return {slots,active};
}
export const REVEAL_SLATE=1.2,REVEAL_PROOF=2;
export function revealPlayback(seconds:number,audio:boolean,elapsed:number){
 const speed=audio?1:2,playLength=Math.max(1,seconds)/speed;
 const stage=elapsed<REVEAL_SLATE?'slate':elapsed<REVEAL_SLATE+playLength?'replay':elapsed<REVEAL_SLATE+playLength+REVEAL_PROOF?'proof':'ready';
 return {stage,speed,position:Math.min(seconds,Math.max(0,(elapsed-REVEAL_SLATE)*speed)),total:REVEAL_SLATE+playLength+REVEAL_PROOF};
}
