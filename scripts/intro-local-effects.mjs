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
  // Six staggered clap streams: sharp broadband attacks, not pitched beeps.
  let claps=0;for(let j=0;j<6;j++){const v=time*(3.7+j*.39)+j*.173+.065*Math.sin(time*(1.7+j*.12)+j);const a=v-Math.floor(v);claps+=Math.exp(-a*35)*Math.min(1,a*400);}
  const clap=.25*claps*(noise-.45*low);
  let voices=0;for(let j=0;j<5;j++){const f=240+j*49,phi=2*Math.PI*(f*time+(4+j)*Math.sin(time*(4+j*.3)+j));const env=.55+.45*Math.sin(time*(8+j*1.9)+j*2);voices+=env*(Math.sin(phi)+.35*Math.sin(phi*2)+.14*Math.sin(phi*3));}
  const cheer=crowd*.36*Math.tanh((.36*low+.13*slow+.14*voices+clap)*2.1);
  const charge=ease((t-15.25)/.55)*(1-ease((t-18.76)/.24)),rise=ease((t-15.25)/3.5),age=Math.max(0,time-15.25/editRate);
  const phase=2*Math.PI*(63*age+18*age*age);
  const hum=charge*(.048*Math.sin(phase)+.025*Math.sin(phase*2.02)+.042*low)*(.55+.45*rise);
  let zap=0;for(let j=0;j<electricStarts.length;j++){const x=t-electricStarts[j];if(x>=0&&x<.25){const env=ease(x/.055)*(1-ease((x-.095)/.155)),strength=.68+.32*ease(j/Math.max(1,electricStarts.length-1));zap+=strength*env*(.068*(noise-low)+.014*Math.sin(2*Math.PI*(910*time+11*Math.sin(time*117))));}}zap=Math.max(-.13,Math.min(.13,zap));
  stereo[i*2]=cheer+hum+zap*.92;stereo[i*2+1]=cheer*.94+hum+zap*1.08;
 }
 return stereo;
}

// Crowd is mixed into the same PCM as the orchestra; never depend on a second media player.
export function mixIntroCrowd(bus,local,rate,editRate,recordings=[]){
 const begin=1.42/editRate,end=4.26/editRate,first=Math.ceil(begin*rate),last=Math.min(bus.length/2,Math.ceil(end*rate));
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const tracks=recordings.filter(x=>x?.length>rate*.2).map(x=>{let sum=0;for(const v of x)sum+=v*v;return {x,gain:Math.min(8,.14/Math.max(.001,Math.sqrt(sum/x.length)))};});
 let added=0,backing=0,peak=0,count=0,originalPeak=0;for(let i=0;i<bus.length;i++)originalPeak=Math.max(originalPeak,Math.abs(bus[i]+local[i]));
 // Bound this new opening-only layer so the existing announcer limiter cannot be driven by it.
 const ceiling=Math.min(.93,Math.max(.70,originalPeak));
 for(let f=0;f<bus.length/2;f++){
  const i=f*2;
  if(f<first||f>=last){bus[i]+=local[i];bus[i+1]+=local[i+1];continue;}
  const t=f/rate*editRate,env=ease((t-1.42)/.34)*(1-ease((t-3.48)/.78)),off=f-first;
  for(let ch=0;ch<2;ch++){
   const idx=i+ch,base=bus[idx]*(1-.48*env);let real=0;
   for(const {x,gain} of tracks){const k=off*2+ch;if(k<x.length)real+=x[k]*gain;}
   const foreground=local[idx]+env*real*.85,output=Math.max(-ceiling,Math.min(ceiling,base+foreground));
   const delta=output-base;added+=delta*delta;backing+=base*base;peak=Math.max(peak,Math.abs(output));count++;bus[idx]=output;
  }
 }
 return {start:begin,end,recordings:tracks.length,addedRms:Math.sqrt(added/Math.max(1,count)),backingRms:Math.sqrt(backing/Math.max(1,count)),peak};
}
