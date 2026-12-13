// The banner clock is the source of truth; no asynchronous network TTS request.
export const INTRO_VOICE_START=14.61,INTRO_VOICE_LIMIT=17.92;
export const INTRO_VOICE_TEXT='박종범의~ 브레인 서바이버!';
export type VoiceCandidate={name:string;lang:string;localService?:boolean;default?:boolean};
export function chooseKoreanVoice<T extends VoiceCandidate>(voices:T[]):T|undefined{
 const ko=voices.filter(v=>/^ko(?:[-_]|$)/i.test(v.lang));
 const male=(v:T)=>/(?:injoon|hyunsu|bongjin|gookmin|seojun|준|현수|봉진|남성|\bmale\b|\bman\b)/i.test(v.name);
 const female=(v:T)=>/(?:sunhi|soonbok|jimin|yuna|여성|female)/i.test(v.name);
 return [...ko].sort((a,b)=>((male(b)?100:0)-(female(b)?20:0)+(b.localService?5:0)+(b.default?1:0))-((male(a)?100:0)-(female(a)?20:0)+(a.localService?5:0)+(a.default?1:0)))[0];
}
export function voiceCueAt(time:number,played:boolean,enabled:boolean){return enabled&&!played&&time>=INTRO_VOICE_START&&time<INTRO_VOICE_START+.55;}
export function primeIntroVoice(){try{window.speechSynthesis?.getVoices();}catch{}}
export function playIntroVoice(volume:number,onEnd:()=>void):()=>void{
 let done=false;const end=()=>{if(done)return;done=true;onEnd();};
 try{
  const synth=window.speechSynthesis;if(!synth||typeof SpeechSynthesisUtterance==='undefined'||volume<=0){end();return ()=>{};}
  const voices=synth.getVoices(),voice=chooseKoreanVoice(voices);
  // If voices have not finished loading, let the system resolve ko-KR.
  if(voices.length&&!voice){end();return ()=>{};}
  const utterance=new SpeechSynthesisUtterance(INTRO_VOICE_TEXT);utterance.lang='ko-KR';
  if(voice)utterance.voice=voice;
  utterance.rate=1.05;utterance.pitch=.91;utterance.volume=Math.min(1,Math.max(0,volume));
  utterance.onend=end;utterance.onerror=end;synth.speak(utterance);
  return ()=>{if(!done){done=true;utterance.onend=null;utterance.onerror=null;synth.cancel();onEnd();}};
 }catch{end();return ()=>{};}
}
