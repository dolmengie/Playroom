// PCM renderer shared with the regression tests. Phone speakers reproduce the
// upper harmonics much better than a quiet low-frequency oscillator.
export const AUDIO_RATE=24000;
export const QUIZ_AUDIO_START_DELAY=.10;
export const FART_TONE_DURATION=.43;
export const RINGTONE_IDS=[1,2,3,4,5,6,7,8] as const;
const ringtoneBank=new Map<number,Float32Array>();
let ringtoneLoading:Promise<void>|undefined;
export function installRingtoneSample(id:number,pcm:Float32Array){if(pcm.length!==AUDIO_RATE*2||!pcm.every(Number.isFinite))throw Error('Invalid ringtone '+id);ringtoneBank.set(id,pcm);}
export function ensureRingtones(){if(RINGTONE_IDS.every(id=>ringtoneBank.has(id)))return Promise.resolve();if(!ringtoneLoading)ringtoneLoading=Promise.allSettled(RINGTONE_IDS.filter(id=>!ringtoneBank.has(id)).map(async id=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);try{const r=await fetch('/audio/ringtones/'+id+'.f32',{signal:controller.signal});if(!r.ok)throw Error('벨소리 파일을 불러오지 못했습니다');const raw=await r.arrayBuffer();if(raw.byteLength!==AUDIO_RATE*2*4)throw Error('잘못된 전화벨 파일 '+id);installRingtoneSample(id,new Float32Array(raw));}finally{clearTimeout(timer);}})).then(results=>{if(results.some(r=>r.status==='rejected'))throw Error('벨소리 일부를 불러오지 못했습니다');}).finally(()=>{ringtoneLoading=undefined;});return ringtoneLoading;}

export const FART_SAMPLE_IDS=[1,2,3] as const;
const fartBank=new Map<number,Float32Array>();
let fartLoading:Promise<void>|undefined;
// Round notes already contain seeded random numbers; map them consistently for every device and replay.
export function fartSampleId(hz:number){return 1+hz%3;}
export function installFartSample(pcm:Float32Array,id=1){if(!FART_SAMPLE_IDS.some(n=>n===id)||pcm.length!==AUDIO_RATE*FART_TONE_DURATION||!pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||!pcm.some(v=>Math.abs(v)>.2))throw Error('Invalid recorded fart');fartBank.set(id,pcm);}
export function ensureFartSample(){if(FART_SAMPLE_IDS.every(id=>fartBank.has(id)))return Promise.resolve();if(!fartLoading)fartLoading=Promise.allSettled(FART_SAMPLE_IDS.filter(id=>!fartBank.has(id)).map(async id=>{const response=await fetch(id===1?'/audio/farts/fart.f32':'/audio/farts/fart-'+id+'.f32',{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Recorded fart unavailable: '+id);const raw=await response.arrayBuffer();if(raw.byteLength!==AUDIO_RATE*FART_TONE_DURATION*4)throw Error('Invalid recorded fart length');installFartSample(new Float32Array(raw),id);})).then(results=>{if(results.some(r=>r.status==='rejected'))throw Error('Recorded fart sample unavailable');}).finally(()=>{fartLoading=undefined;});return fartLoading;}
export const ensureQuizRecording=(id:string|null|undefined)=>id==='ringtone'?ensureRingtones():id==='fart-count'?ensureFartSample():Promise.resolve();

export function audioPlan(id:string,notes:number[],references:number[][]=[]){
 const interval=id==='fart-count'?.66:id==='ringtone'?2.1:.5;
 const batches=references.length?[...references,notes]:[notes];
 let time=.45;
 const steps=batches.map((tones,index)=>{const label=references.length?(index<references.length?(index+1)+'번 비교 음원':'문제 음원'):'문제 음원';const start=time;time+=tones.length*interval+(id==='ringtone'?.6:1.05);return {label,start,tones,interval};});
 return {steps,duration:time+.25};
}
export function renderTone(id:string,hz:number,rate=AUDIO_RATE){
 if(id==='ringtone'){const sample=ringtoneBank.get(hz);if(!sample)throw Error('Ringtone sample not loaded: '+hz);if(rate===AUDIO_RATE)return sample;return Float32Array.from({length:rate*2},(_,i)=>sample[Math.min(sample.length-1,Math.floor(i*AUDIO_RATE/rate))]);}
 if(id==='fart-count'){const length=Math.round(rate*FART_TONE_DURATION);if(!hz)return new Float32Array(length);const sample=fartBank.get(fartSampleId(hz));if(!sample)throw Error('Recorded fart not loaded: '+fartSampleId(hz));return rate===AUDIO_RATE?sample:Float32Array.from({length},(_,i)=>sample[Math.min(sample.length-1,Math.floor(i*AUDIO_RATE/rate))]);}
 const dur=.38;
 const n=Math.round(rate*dur),out=new Float32Array(n);if(!hz)return out;
 const f=hz;
 for(let i=0;i<n;i++){const t=i/rate,attack=Math.min(1,t/.014),release=Math.min(1,(dur-t)/.045),envelope=attack*release;
 let y=0;
 if(id==='xylophone'){const a=2*Math.PI*f*t;y=(Math.sin(a)+.42*Math.sin(a*3.98)*Math.exp(-t*13)+.16*Math.sin(a*2))*Math.exp(-t*3.6)*.59*envelope;}

 out[i]=Math.max(-.94,Math.min(.94,y));}
 return out;
}
export function renderRound(id:string,notes:number[],references:number[][]=[],rate=AUDIO_RATE){
 const plan=audioPlan(id,notes,references),pcm=new Float32Array(Math.ceil(plan.duration*rate));
 for(const step of plan.steps)step.tones.forEach((hz,i)=>{if(hz)pcm.set(renderTone(id,hz,rate),Math.round((step.start+i*step.interval)*rate));});
 return {pcm,plan};
}
