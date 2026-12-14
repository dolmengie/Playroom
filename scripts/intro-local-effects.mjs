// Original procedural sound effects, not replacement music. All cues use film time.
export function makeIntroEffects(rate,editRate,electricStarts){
 const duration=18,stereo=new Float32Array(Math.round(rate*duration)*2);
 let seed=739391,low=0,slow=0;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 for(let i=0;i<stereo.length/2;i++){
  const time=i/rate,t=time*editRate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;
  low=.92*low+.08*noise;slow=.992*slow+.008*noise;
  const crowd=ease((t-1.42)/.34)*(1-ease((t-3.48)/.78));
  const clap=Math.pow(Math.max(0,Math.sin(time*31.4)+.20*Math.sin(time*57.3)),5)*.032*noise;
  const cheer=crowd*(.085*low+.065*slow+.045*Math.sin(2*Math.PI*(245*time+4*Math.sin(time*4)))*(.5+.5*Math.sin(time*19))+.038*Math.sin(2*Math.PI*(357*time+3*Math.sin(time*5)))+clap);
  const charge=ease((t-15.25)/.55)*(1-ease((t-18.76)/.24)),rise=ease((t-15.25)/3.5),age=Math.max(0,time-15.25/editRate);
  const phase=2*Math.PI*(63*age+18*age*age);
  const hum=charge*(.048*Math.sin(phase)+.025*Math.sin(phase*2.02)+.042*low)*(.55+.45*rise);
  let zap=0;for(let j=0;j<electricStarts.length;j++){const x=t-electricStarts[j];if(x>=0&&x<.25){const env=ease(x/.055)*(1-ease((x-.095)/.155)),strength=.68+.32*ease(j/Math.max(1,electricStarts.length-1));zap+=strength*env*(.068*(noise-low)+.014*Math.sin(2*Math.PI*(910*time+11*Math.sin(time*117))));}}zap=Math.max(-.13,Math.min(.13,zap));
  stereo[i*2]=cheer+hum+zap*.92;stereo[i*2+1]=cheer*.94+hum+zap*1.08;
 }
 return stereo;
}
