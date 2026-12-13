// A recorded announcer is preloaded and unlocked by the entry button.
// The film's banner clock is the source of truth; never fall back to robotic TTS.
export const INTRO_VOICE_START=14.61,INTRO_VOICE_LIMIT=17.92;
export const INTRO_VOICE_URL='/audio/brain-survival-announcer.mp3';
let context:AudioContext|null=null,buffer:AudioBuffer|null=null,loading:Promise<void>|null=null;
let fallback:HTMLAudioElement|null=null;
export function voiceCueAt(time:number,played:boolean,enabled:boolean){return enabled&&!played&&time>=INTRO_VOICE_START&&time<INTRO_VOICE_START+.55;}
export function primeIntroVoice(){
 try{
  if(!fallback){fallback=new Audio(INTRO_VOICE_URL);fallback.preload='auto';fallback.load();}
 }catch{}
 try{
  const C=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!C)return;
  if(!context||context.state==='closed')context=new C();
  const c=context;
  if(c.state!=='running')void c.resume().catch(()=>{});
  if(!buffer&&!loading)loading=fetch(INTRO_VOICE_URL).then(r=>{
   if(!r.ok)throw new Error('Intro voice unavailable');
   return r.arrayBuffer();
  }).then(bytes=>c.decodeAudioData(bytes)).then(decoded=>{buffer=decoded;}).catch(()=>{}).finally(()=>{loading=null;});
 }catch{}
}
export function playIntroVoice(volume:number,onEnd:()=>void):()=>void{
 let done=false,stop=()=>{};
 const end=()=>{if(done)return;done=true;onEnd();};
 const level=Math.min(1,Math.max(0,volume));
 if(!(level>0)){end();return ()=>{};}
 try{
  const c=context;
  if(c&&c.state==='running'&&buffer){
   const source=c.createBufferSource(),gain=c.createGain();
   source.buffer=buffer;gain.gain.value=level;source.connect(gain);gain.connect(c.destination);
   const cleanup=()=>{source.disconnect();gain.disconnect();};
   source.onended=()=>{cleanup();end();};
   stop=()=>{source.onended=null;try{source.stop();}catch{}cleanup();end();};
   source.start();return ()=>{if(!done)stop();};
  }
 }catch{}
 // A preloaded media element is a fallback for browsers lacking Web Audio.
 try{
  const a=fallback??new Audio(INTRO_VOICE_URL);fallback=a;
  a.pause();a.currentTime=0;a.volume=level;
  const cleanup=()=>{a.removeEventListener('ended',finish);a.removeEventListener('error',finish);};
  const finish=()=>{cleanup();end();};
  a.addEventListener('ended',finish,{once:true});a.addEventListener('error',finish,{once:true});
  stop=()=>{cleanup();a.pause();try{a.currentTime=0;}catch{}end();};
  void a.play().catch(finish);
  return ()=>{if(!done)stop();};
 }catch{end();return ()=>{};}
}
