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
  const charge=ease((t-15.25)/.55)*(1-ease((t-18.76)/.24)),rise=ease((t-15.25)/3.5),age=Math.max(0,time-15.25/editRate);
  const phase=2*Math.PI*(63*age+18*age*age);
  const hum=charge*(.048*Math.sin(phase)+.025*Math.sin(phase*2.02)+.042*low)*(.55+.45*rise);
  let zap=0;for(let j=0;j<electricStarts.length;j++){const x=t-electricStarts[j];if(x>=0&&x<.25){const env=ease(x/.055)*(1-ease((x-.095)/.155)),strength=.68+.32*ease(j/Math.max(1,electricStarts.length-1));zap+=strength*env*(.068*(noise-low)+.014*Math.sin(2*Math.PI*(910*time+11*Math.sin(time*117))));}}zap=Math.max(-.13,Math.min(.13,zap));
  stereo[i*2]=hum+zap*.92;stereo[i*2+1]=hum+zap*1.08;
 }
 return stereo;
}

// Crowd is mixed into the same PCM as the orchestra; never depend on a second media player.
export function mixIntroCrowd(bus,local,rate,editRate){
 const begin=1.42/editRate,end=4.26/editRate,first=Math.ceil(begin*rate),last=Math.min(bus.length/2,Math.ceil(end*rate));
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 let added=0,backing=0,peak=0,count=0,originalPeak=0;for(let i=0;i<bus.length;i++)originalPeak=Math.max(originalPeak,Math.abs(bus[i]+local[i]));
 // Bound this new opening-only layer so the existing announcer limiter cannot be driven by it.
 const ceiling=Math.min(.93,Math.max(.70,originalPeak));
 for(let f=0;f<bus.length/2;f++){
  const i=f*2;
  if(f<first||f>=last){bus[i]+=local[i];bus[i+1]+=local[i+1];continue;}
  const t=f/rate*editRate,env=ease((t-1.42)/.34)*(1-ease((t-3.48)/.78));
  for(let ch=0;ch<2;ch++){
   const idx=i+ch,base=bus[idx]*(1-.48*env);
   const foreground=local[idx],output=Math.max(-ceiling,Math.min(ceiling,base+foreground));
   const delta=output-base;added+=delta*delta;backing+=base*base;peak=Math.max(peak,Math.abs(output));count++;bus[idx]=output;
  }
 }
 return {start:begin,end,recordings:0,addedRms:Math.sqrt(added/Math.max(1,count)),backingRms:Math.sqrt(backing/Math.max(1,count)),peak};
}

// Select the loudest continuous stereo excerpt and shape only its volume.
export function crowdCrescendo(sample,rate,editRate){
 const first=Math.ceil(1.42/editRate*rate),last=Math.ceil(4.26/editRate*rate),count=last-first,frames=Math.floor(sample.length/2);
 if(frames<count)throw Error('Crowd recording shorter than cue');
 const hop=Math.max(1,Math.round(rate*.025));let energy=0;
 for(let j=0;j<count*2;j++)energy+=sample[j]**2;
 let best=0,max=energy;
 for(let k=hop;k+count<=frames;k+=hop){
  for(let j=2*(k-hop);j<2*k;j++)energy-=sample[j]**2;
  for(let j=2*(k-hop+count);j<2*(k+count);j++)energy+=sample[j]**2;
  if(energy>max){max=energy;best=k;}
 }
 const rms=Math.sqrt(max/(2*count));if(!Number.isFinite(rms)||rms<.005)throw Error('Silent crowd recording');
 const out=new Float32Array(Math.round(rate*18)*2),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 let peak=0,sum=0;
 for(let j=0;j<count;j++){
  const t=(first+j)/rate*editRate;
  const env=(.22+.78*ease((t-1.42)/1.12))*ease((t-1.42)/.18)*(1-ease((t-3.48)/.78));
  for(let ch=0;ch<2;ch++){const x=sample[(best+j)*2+ch]*env;out[(first+j)*2+ch]=x;peak=Math.max(peak,Math.abs(x));sum+=x*x;}
 }
 const gain=Math.min(.17/Math.sqrt(sum/(count*2)),.52/Math.max(peak,.001));
 for(let i=first*2;i<last*2;i++)out[i]*=gain;
 return {audio:out,sourceStart:best/rate,sourceEnd:(best+count)/rate,sourceRms:rms,gain};
}
