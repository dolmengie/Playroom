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

// A crowd of individually timed, spatially varied copies of a recorded handclap.
// No noise generator, oscillator, crowd voice or synthetic tick is used here.
export function recordedApplause(sample,rate,editRate){
 if(!sample||sample.length<rate*.1)throw Error('Recorded clap required');
 const frames=Math.floor(sample.length/2),window=Math.min(frames,Math.round(rate*.36));
 let peakAt=0,peak=0;for(let i=0;i<frames;i++){const x=Math.max(Math.abs(sample[2*i]),Math.abs(sample[2*i+1]));if(x>peak){peak=x;peakAt=i;}}
 if(peak<.005)throw Error('Silent clap source');
 const start=Math.max(0,Math.min(frames-window,peakAt-Math.round(rate*.035)));
 const out=new Float32Array(Math.round(rate*18)*2),first=1.42/editRate,last=4.26/editRate;
 let seed=271923;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let person=0;person<15;person++){
  const pan=rnd()*1.7-.85,period=.22+rnd()*.18,offset=rnd()*.28,level=.35+rnd()*.65;
  for(let t=first+offset;t<last;t+=period+(rnd()-.5)*.1){
   const pitch=.78+rnd()*.48,gain=level*(.7+rnd()*.3),at=Math.round(t*rate);
   for(let j=0;j<window/pitch&&at+j<out.length/2;j++){
    const q=j*pitch,k=Math.floor(q),frac=q-k;if(k+1>=window)break;
    const i=2*(start+k),m=(sample[i]+sample[i+1])*.5,n=(sample[i+2]+sample[i+3])*.5;
    const env=Math.min(1,j/(rate*.003),Math.max(0,(window-q)/(rate*.045))),v=(m+(n-m)*frac)*env*gain;
    out[(at+j)*2]+=v*Math.sqrt(1-pan);out[(at+j)*2+1]+=v*Math.sqrt(1+pan);
    for(const [delay,decay] of [[.034,.17],[.069,.12],[.107,.065]]){const dest=at+j+Math.round(delay*rate);if(dest<out.length/2){out[dest*2]+=v*decay*(1+pan*.35);out[dest*2+1]+=v*decay*(1-pan*.35);}}
   }
  }
 }
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 let energy=0,n=0;for(let f=0;f<out.length/2;f++){const t=f/rate*editRate,env=ease((t-1.42)/.34)*(1-ease((t-3.48)/.78));for(let ch=0;ch<2;ch++){const i=f*2+ch;out[i]*=env;if(t>=1.42&&t<4.26){energy+=out[i]**2;n++;}}}
 const rms=Math.sqrt(energy/Math.max(1,n));if(rms<.0001)throw Error('Silent applause mix');
 const gain=.14/rms;for(let i=0;i<out.length;i++)out[i]=.38*Math.tanh(out[i]*gain/.38);
 return out;
}
