// Convert a server deadline to local clock once per deadline. Repeated room broadcasts
// cannot jump the countdown or restart a running audio/animation scene.
export type Deadline={scope:string;raw:number;local:number};
export function localDeadline(scope:string,raw:number|null,serverNow:number|undefined,received:number,previous:Deadline|null){
 if(raw===null)return null;
 if(previous?.scope===scope&&previous.raw===raw)return previous;
 const local=Number.isFinite(serverNow)?received+Math.max(0,raw-serverNow!):raw;
 return {scope,raw,local};
}

// Bounded low-RTT estimate; phase anchors remain immutable once received.
export function oneWayDelay(samples:number[]):number{
 const valid=samples.filter(v=>Number.isFinite(v)&&v>=0&&v<=4000).slice(-8);
 return valid.length?Math.min(500,Math.min(...valid)/2):0;
}
export function adjustedServerTime(serverNow:number|undefined,samples:number[]):number|undefined{
 return typeof serverNow==='number'&&Number.isFinite(serverNow)?serverNow+oneWayDelay(samples):serverNow;
}
