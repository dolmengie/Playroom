// Only level-adjust an existing waveform. Never generate or synthesize a sound.
export function levelRecordedFart(samples){
 if(samples.length!==10320||!samples.every(Number.isFinite))throw Error('Invalid recorded waveform');
 const faded=Float32Array.from(samples,(x,i)=>i===0||i===10319?0:x*Math.min(1,i/120,(10319-i)/240));
 const peakOf=a=>a.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
 const rmsOf=a=>Math.sqrt(a.reduce((p,x)=>p+x*x,0)/a.length);
 const peak=peakOf(faded),originalRms=rmsOf(faded);
 if(peak<=.03||originalRms===0)throw Error('Real recording must contain an audible signal');
 const initialGain=Math.min(.24/originalRms,.94/peak);
 let gain=initialGain,processed=Float32Array.from(faded,x=>x*gain);
 const initialRms=rmsOf(processed);
 // Preserve the linear waveform when sufficient. For a high-crest event,
 // gently compress only the peaks and increase level, bounded to 2x original gain.
 if(initialRms<=.12){
  const knee=x=>{if(x===0)return 0;const a=Math.abs(x);return Math.sign(x)*(a<=.70?a:.70+.24*Math.tanh((a-.70)/.24));};
  for(let step=0;step<=20;step++){
   gain=initialGain*(1+step*.05);
   processed=Float32Array.from(faded,x=>knee(x*gain));
   if(rmsOf(processed)>=.14)break;
  }
 }
 const rms=rmsOf(processed),outputPeak=peakOf(processed);
 if(!(rms>.12&&outputPeak<=.940001&&processed.every(Number.isFinite)&&processed[0]===0&&processed.at(-1)===0))throw Error('Recorded fart must remain audible and bounded: '+rms+' peak '+outputPeak);
 return {processed,rms,peak:outputPeak,gain,initialRms};
}
