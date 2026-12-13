// Shared deterministic stage motion, independent of browser frame rate.
export const unit=(v:number)=>Math.max(0,Math.min(1,v));
export const soft=(v:number)=>{const t=unit(v);return t*t*(3-2*t);};
export function swapMotion(slot:number,dest:number,progress:number,front:boolean){
 const p=unit(progress),travel=soft((p-.08)/.84),cross=Math.sin(Math.PI*travel),distance=Math.abs(dest-slot);
 return {x:slot+(dest-slot)*travel,lane:(front?1:-1)*cross*(distance>1?5:3.5),scale:1+(front?.035:-.045)*cross,direction:dest<slot?-1:1,progress:unit((p-.04)/.92)};
}
export function raceMotion(elapsed:number,duration:number,end:number){
 const q=unit(elapsed/Math.max(1,duration*.73)),travel=q*q*(3-2*q);
 return {position:end*travel,running:q>.015&&q<.99,progress:((elapsed*1.6)%1+1)%1};
}
export function performanceBeat(elapsed:number,duration:number,count:number){
 const span=duration/Math.max(1,count),index=Math.max(0,Math.min(count-1,Math.floor(elapsed/Math.max(.01,span)))),p=unit((elapsed-index*span)/Math.max(.01,span));
 return {index,progress:unit((p-.06)/.83),active:p>=.06&&p<.9};
}
