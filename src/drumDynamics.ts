// The drum-only waveshaper supplies 1.8× original amplitude (1.2× the prior 1.5× setting).
// A smooth peak knee prevents overload without modifying the source recording,
// delaying the cymbal onset, or applying compression to BGM/other cues.
export function drumBoostSample(sample:number){
 const x=sample*1.8,a=Math.abs(x),knee=.82,ceiling=.98;
 return Math.sign(x)*(a<=knee?a:knee+(ceiling-knee)*Math.tanh((a-knee)/(ceiling-knee)));
}
export function drumBoostCurve(){
 return Float32Array.from({length:8193},(_,i)=>drumBoostSample(i/4096-1));
}
