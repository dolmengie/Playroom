// Preserve the original backing mix at its original gain; only the voice
// may be limited when the combined signal runs out of digital headroom.
export const ANNOUNCER_GAP=.3,ANNOUNCER_BOOST=2.25;
// The source's measured quiet interval separates the Korean name and English title.
// Replace that interval (rather than adding to it) with exactly 300 ms.
export function paceAnnouncer(voice,rate){
 const left=Math.round(.64*rate),right=Math.round(.70*rate),gap=Math.round(ANNOUNCER_GAP*rate),frames=voice.length/2;
 if(frames<=right)throw Error('Announcer source too short');
 const result=new Float32Array((frames-(right-left)+gap)*2);
 result.set(voice.subarray(0,left*2));
 result.set(voice.subarray(right*2),(left+gap)*2);
 const fade=Math.max(1,Math.round(.004*rate));
 for(let j=0;j<fade;j++)for(let ch=0;ch<2;ch++){
  result[(left-1-j)*2+ch]*=j/fade;
  result[(left+gap+j)*2+ch]*=j/fade;
 }
 return result;
}
export function mixAnnouncer(bus,voice,rate,start,boost=ANNOUNCER_BOOST){
 const peakOf=a=>{let p=0;for(const v of a)p=Math.max(p,Math.abs(v));return p;};
 const backingNorm=Math.min(1,.94/Math.max(peakOf(bus),1e-9));
 for(let i=0;i<bus.length;i++)bus[i]*=backingNorm;
 const compressed=new Float32Array(voice.length);
 let sum=0;for(let i=0;i<voice.length;i++){const x=Math.tanh(voice[i]*2.8)/Math.tanh(2.8);compressed[i]=x;sum+=x*x;}
 const gain=boost*Math.min(.39/Math.max(Math.sqrt(sum/voice.length),1e-9),.92/Math.max(peakOf(compressed),1e-9));
 const offset=Math.round(start*rate),frames=Math.floor(voice.length/2),release=1-Math.exp(-1/(rate*.006));
 let limiter=1,addedSquares=0,backingSquares=0,addedPeak=0,limitedFrames=0;
 for(let f=0;f<frames&&offset+f<bus.length/2;f++){
  const t=f/rate,tail=(frames-f)/rate,env=Math.min(1,t/.008,tail/.035);
  const i=(offset+f)*2,l=compressed[f*2]*gain*env,r=compressed[f*2+1]*gain*env;
  const room=(b,v)=>v>0?(.985-b)/v:v<0?(-.985-b)/v:1;
  const allowed=Math.max(0,Math.min(1,room(bus[i],l),room(bus[i+1],r)));
  limiter=Math.min(allowed,limiter+(1-limiter)*release);
  if(limiter<.999)limitedFrames++;
  backingSquares+=bus[i]**2+bus[i+1]**2;
  const dl=l*limiter,dr=r*limiter;addedSquares+=dl*dl+dr*dr;addedPeak=Math.max(addedPeak,Math.abs(dl),Math.abs(dr));
  bus[i]+=dl;bus[i+1]+=dr;
 }
 return {backingNorm,voiceGain:gain,addedRms:Math.sqrt(addedSquares/Math.max(1,frames*2)),backingRms:Math.sqrt(backingSquares/Math.max(1,frames*2)),addedPeak,limitedFrames,ducking:false,voiceTargetRms:.39*boost,requestedVoiceBoost:boost};
}
