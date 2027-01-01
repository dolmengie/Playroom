import type {RoomTheme} from './roomTheme';
import {useEffect,useRef,useState} from 'react';
import {drumBoostCurve} from './drumDynamics';
import {BREATH_EXHALE,BREATH_END,EDIT_RATE} from './HeroBlocking';
import {TRACKS,holidayProfile,holidayFile,type MotionCue} from './holidayDesign';
export {TRACKS} from './holidayDesign';
type Track=keyof typeof TRACKS|'intro';
type Cue=MotionCue|'teamReveal'|'resultDrum'|'resultFinalDrum'|'resultImpact'|'resultWrong'|'resultWin'|'countdown'|'countdownLast'|'answerTick'|'answerHurry'|'answerFinal'|'countCheck'|'click'|'start'|'answer'|'tick'|'reveal'|'correct'|'finish'|'toss'|'eat'|'swap'|'submit'|'pop';
const INTRO_TRACK_URL='/audio/bgm/v24/intro.wav';
const ROOT='https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
const LOBBY_MIRROR='https://commons.wikimedia.org/wiki/Special:FilePath/We_Wish_you_a_Merry_Christmas_%28ISRC_USUAN1100369%29.mp3';
export const remoteTrack=(k:keyof typeof TRACKS)=>k==='holidayTree'?'https://commons.wikimedia.org/wiki/Special:FilePath/Oh%2C_Christmas_Tree_%28ISRC_USUAN1100366%29.mp3':ROOT+encodeURIComponent(holidayFile(k))+'.mp3';
export function musicFor(screen:string,host:boolean,id:string|null|undefined,phase:string|undefined,status:string|undefined):Track|null{
 if(screen==='welcome')return 'intro';
 if(screen==='home'||screen==='join')return 'holidayLobby';
 if(status==='PAUSED'||!host)return null;
 if(status==='ENDED')return 'holidayLobby';
 if(!id||phase==='WAITING')return 'holidayLobby';
 if(['ringtone','xylophone','fart-count'].includes(id)&&['INTRO','MEMORIZE','ANSWERING','REVEALED'].includes(phase||''))return null;
 // Dedicated festive result music, unchanged between reveal and confirmation.
 if(['TEAM_REVEAL','TEAM_CONFIRMED'].includes(phase||''))return 'holidayShow';
 return holidayProfile(id).track;
}
// Keep the quiz/paused silence and the cinematic audio timeline intact.
// Reuse the instrumental tracks already packaged with the show.
export function themedTrack(track:Track|null,theme:RoomTheme):Track|null{
 if(!track||track==='intro'||theme==='year-end')return track;
 if(track==='holidayLobby')return theme==='new-year'?'holidayDance':'holidaySneak';
 if(track==='holidayShow')return theme==='new-year'?'holidayDrama':'holidayDance';
 if(track==='holidayRush')return 'holidayDrama';
 return track==='holidayComic'?'holidayDance':'holidaySneak';
}
const cueNotes:Record<Cue,[number,number,number][]>={step:[[112,0,.07]],swish:[[350,0,.12]],land:[[90,0,.15]],chime:[[784,0,.12],[1047,.09,.10]],cardFlip:[[550,0,.045],[290,.04,.055]],splash:[[210,0,.08],[390,.055,.09]],hit:[[120,0,.10],[420,.02,.10]],digit:[[660,0,.065]],danceBeat:[[140,0,.09],[440,.035,.08]],teamReveal:[[196,0,.16],[294,.13,.18],[392,.27,.19],[587,.44,.28],[784,.66,.48],[392,.66,.48]],resultDrum:[[105,0,.10],[120,.18,.10],[135,.35,.10],[150,.51,.10],[165,.65,.10],[180,.79,.10],[185,.97,.12],[190,1.15,.12],[195,1.33,.12],[205,1.51,.12],[215,1.69,.10],[230,1.79,.10]],resultFinalDrum:[],resultImpact:[[100,0,.32],[220,0,.30],[440,.04,.43]],resultWrong:[[392,0,.22],[349,.25,.22],[262,.50,.24],[196,.76,.48]],resultWin:[[392,0,.20],[523,.22,.20],[659,.44,.22],[784,.68,.28],[1047,1,.55],[523,1,.55],[659,1,.55],[784,1,.55],[1047,1.7,.65],[784,1.7,.65],[1319,1.7,.65]],countdown:[[880,0,.24]],countdownLast:[[1175,0,.34]],answerTick:[[880,0,.20],[1109,.22,.18]],answerHurry:[[988,0,.15],[1175,.17,.15],[1397,.34,.18]],answerFinal:[[1047,0,.14],[1319,.16,.14],[1568,.32,.23]],countCheck:[[1320,0,.12]],click:[[660,0,.065]],start:[[392,0,.12],[523,.12,.12],[659,.24,.12],[784,.36,.26]],answer:[[523,0,.13],[784,.15,.25]],tick:[[880,0,.075]],reveal:[[330,0,.10],[494,.11,.10],[659,.22,.12],[880,.35,.35]],correct:[[523,0,.12],[659,.13,.12],[784,.26,.14],[1047,.41,.35]],finish:[[392,0,.16],[523,.17,.16],[659,.34,.16],[784,.51,.42]],toss:[[330,0,.15],[660,.08,.17]],eat:[[170,0,.07],[130,.12,.065]],swap:[[245,0,.10],[330,.07,.12]],submit:[[660,0,.08],[880,.09,.16]],pop:[[220,0,.07],[480,0,.045]]};
function renderResultWave(notes:[number,number,number][],triangle:boolean,gain:number){
 const rate=24000, frames=Math.ceil((Math.max(...notes.map(([,offset,duration])=>offset+duration))+.025)*rate), mix=new Float32Array(frames);
 for(const [hz,offset,duration] of notes){
  const start=Math.round((offset+.005)*rate),length=Math.round(duration*rate);
  for(let i=0;i<length&&start+i<frames;i++){
   const t=i/rate,attack=Math.min(1,t/.012),release=Math.pow(.0001/Math.max(.0002,gain),Math.max(0,(t-.012)/(duration-.012)));
   const sine=Math.sin(2*Math.PI*hz*t),sample=triangle?2/Math.PI*Math.asin(sine):sine;
   mix[start+i]+=sample*gain*attack*release;
  }
 }
 let peak=0;for(const v of mix)peak=Math.max(peak,Math.abs(v));
 const scale=peak>.92?.92/peak:1, bytes=new Uint8Array(44+frames*2),view=new DataView(bytes.buffer);
 const tag=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)bytes[offset+i]=value.charCodeAt(i);};
 tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,frames*2,true);
 for(let i=0;i<frames;i++)view.setInt16(44+i*2,Math.round(mix[i]*scale*32767),true);
 return bytes;
}
const resultWaveUrls=new Map<Cue,string>();
function resultWaveUrl(name:Cue){let url=resultWaveUrls.get(name);if(url)return url;const gain=name==='resultWin'?.19:name==='resultImpact'?.66:.48;const bytes=renderResultWave(cueNotes[name],name!=='resultImpact',gain);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));url='data:audio/wav;base64,'+btoa(binary);resultWaveUrls.set(name,url);return url;}
type ResultMedia={name:Cue;audio:HTMLAudioElement;state:'pending'|'playing'|'failed';started:number};
export function useShowSound(baseTrack:Track|null,level:number,enabled:boolean,resultDucking=false,theme:RoomTheme='year-end'){
 const track=themedTrack(baseTrack,theme);
 const lobby=themedTrack('holidayLobby',theme);
 const resultTrack=themedTrack('holidayShow',theme);
 const audio=useRef<HTMLAudioElement|null>(null),ctx=useRef<AudioContext|null>(null),active=useRef<Track|null>(null),desired=useRef<Track|null>(track),volume=useRef(level),allowed=useRef(enabled),unlocked=useRef(false),introStopped=useRef(true),[blocked,setBlocked]=useState(false),[playing,setPlaying]=useState(false);
 const welcomeAudio=useRef<HTMLAudioElement|null>(null);
 // Warm the dedicated result track before the first transition.
 useEffect(()=>{const pre=new Audio('/audio/bgm/'+resultTrack+'.mp3');pre.preload='auto';pre.load();return()=>{pre.pause();pre.removeAttribute('src');pre.load();};},[resultTrack]);
 const resultMedia=useRef<ResultMedia|null>(null);
 const drumBuffer=useRef<AudioBuffer|null>(null),drumLoad=useRef<Promise<void>|null>(null),drumGain=useRef<GainNode|null>(null),drumSource=useRef<AudioBufferSourceNode|null>(null);
 const stopDrum=()=>{const source=drumSource.current;drumSource.current=null;if(source){try{source.stop();}catch{}}};
 const prepareDrum=(c:AudioContext)=>{if(drumBuffer.current||drumLoad.current)return;const request=fetch('/audio/result/result-drum.wav').then(r=>{if(!r.ok)throw Error('Drum audio '+r.status);return r.arrayBuffer();}).then(b=>c.decodeAudioData(b)).then(b=>{if(ctx.current===c){if(Math.abs(b.duration-7.65)>.025)throw Error('Unexpected drum duration');drumBuffer.current=b;}}).catch(()=>{}).finally(()=>{if(drumLoad.current===request)drumLoad.current=null;});drumLoad.current=request;};
 const stopResult=()=>{const entry=resultMedia.current;resultMedia.current=null;if(entry){entry.audio.onerror=null;entry.audio.pause();entry.audio.removeAttribute('src');entry.audio.load();}};
 const mediaCue=(name:Cue):boolean|null=>{let entry=resultMedia.current;if(entry?.name!==name){stopResult();try{const a=new Audio(resultWaveUrl(name));a.preload='auto';a.volume=Math.min(1,volume.current);entry={name,audio:a,state:'pending',started:performance.now()};resultMedia.current=entry;const attempt=entry;a.onerror=()=>{if(resultMedia.current===attempt&&attempt.state==='pending')attempt.state='failed';};stopNotes();void a.play().then(()=>{if(resultMedia.current===attempt&&attempt.state==='pending')attempt.state='playing';}).catch(()=>{if(resultMedia.current===attempt)attempt.state='failed';});}catch{return null;}}if(entry.state==='playing')return true;if(entry.state==='pending'&&performance.now()-entry.started<350)return false;entry.state='failed';if(entry.audio.getAttribute('src')){entry.audio.onerror=null;entry.audio.pause();entry.audio.removeAttribute('src');entry.audio.load();}return null;};
 const breathPlayed=useRef(false),breathSource=useRef<AudioBufferSourceNode|null>(null);
 const duck=useRef(resultDucking),notes=useRef(new Set<AudioScheduledSourceNode>());duck.current=resultDucking;
 const stopBreath=()=>{const s=breathSource.current;breathSource.current=null;if(s){try{s.stop();}catch{}s.disconnect();}};
 const answerNotes=useRef(new Set<OscillatorNode>());const stopAnswerCountdown=()=>{for(const o of answerNotes.current){try{o.stop();}catch{}}answerNotes.current.clear();};
 const stopNotes=()=>{stopBreath();stopAnswerCountdown();for(const o of notes.current){try{o.stop();}catch{}}notes.current.clear();};
 // A lobby recording can double as game music. Keep gain tied to the scene,
 // including visibility and gesture handlers installed on the first render.
 const lobbyScene=useRef(false);lobbyScene.current=baseTrack==='holidayLobby';
 const bgmVolume=(level:number,t:Track|null)=>Math.min(1,level*(t==='intro'?.78:lobbyScene.current?.32:.48)*(duck.current?.75:1));
 desired.current=track;volume.current=level;allowed.current=enabled;
 const play=(a:HTMLAudioElement)=>{if(desired.current==='intro'&&introStopped.current)return;if(!a.paused&&!a.ended)return;void a.play().then(()=>{if(audio.current===a&&!a.paused){setPlaying(true);setBlocked(false);}}).catch(()=>{if(audio.current===a&&a.paused){setPlaying(false);setBlocked(true);}});};
 const playWelcome=()=>{const a=welcomeAudio.current;if(!a||desired.current!=='intro'||!introStopped.current||!allowed.current||volume.current<=0||document.hidden)return;a.volume=volume.current*.32;if(!a.paused)return;void a.play().catch(()=>{});};
 const start=(force=false)=>{unlocked.current=true;if(force){allowed.current=true;if(volume.current<=0)volume.current=.65;}if(!allowed.current||volume.current<=0||document.hidden)return;try{const C=window.AudioContext||(window as any).webkitAudioContext;if(C){if(!ctx.current||ctx.current.state==='closed')ctx.current=new C();void ctx.current?.resume().catch(()=>{});if(ctx.current)prepareDrum(ctx.current);}}catch{}
 const a=audio.current;if(a&&desired.current){if(desired.current==='intro'&&introStopped.current){playWelcome();return;}a.volume=bgmVolume(volume.current,desired.current);if(!a.getAttribute('src'))a.src=desired.current==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+desired.current+'.mp3';play(a);}};
 useEffect(()=>{const a=new Audio('/audio/bgm/'+lobby+'.mp3');a.preload='auto';a.loop=true;welcomeAudio.current=a;const alternatives=['/audio/bgm/'+lobby+'-backup.mp3','/audio/bgm/'+lobby+'-fallback.wav'];let attempt=0;a.onerror=()=>{if(attempt<alternatives.length){a.src=alternatives[attempt++];playWelcome();}};playWelcome();return()=>{a.onerror=null;a.pause();a.removeAttribute('src');a.load();welcomeAudio.current=null;};},[lobby]);
 useEffect(()=>{const a=welcomeAudio.current;if(!a)return;if(track==='intro'&&introStopped.current&&enabled&&level>0){a.volume=level*.32;playWelcome();}else{a.pause();}},[track,enabled,level]);
 useEffect(()=>{const a=new Audio();a.loop=true;a.preload='auto';audio.current=a;const onPlaying=()=>{if(audio.current===a){setPlaying(true);setBlocked(false);}};const onPause=()=>{if(audio.current===a)setPlaying(false);};a.addEventListener('playing',onPlaying);a.addEventListener('pause',onPause);a.addEventListener('ended',onPause);
 const unlock=()=>start();const visibility=()=>{if(document.hidden){a.pause();welcomeAudio.current?.pause();stopNotes();stopResult();stopDrum();}else if(desired.current==='intro'&&introStopped.current)playWelcome();else if(unlocked.current)start();else if(desired.current&&allowed.current&&volume.current>0)play(a);};
 document.addEventListener('pointerdown',unlock);document.addEventListener('touchend',unlock);document.addEventListener('click',unlock);document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',visibility);const hide=()=>{a.pause();welcomeAudio.current?.pause();stopNotes();stopResult();stopDrum();};window.addEventListener('pagehide',hide);window.addEventListener('pageshow',visibility);
 return()=>{document.removeEventListener('pointerdown',unlock);document.removeEventListener('touchend',unlock);document.removeEventListener('click',unlock);document.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',visibility);a.removeEventListener('playing',onPlaying);a.removeEventListener('pause',onPause);a.removeEventListener('ended',onPause);a.pause();a.onerror=null;a.oncanplay=null;a.removeAttribute('src');a.load();audio.current=null;active.current=null;stopNotes();stopResult();stopDrum();const old=ctx.current;ctx.current=null;drumBuffer.current=null;drumLoad.current=null;void old?.close().catch(()=>{});};},[]);
 useEffect(()=>{const a=audio.current;if(!a)return;if(!enabled||!track||level<=0){a.pause();active.current=null;setPlaying(false);setBlocked(false);return;}
 a.volume=bgmVolume(level,track);if(active.current!==track){a.pause();setPlaying(false);active.current=track;a.loop=track!=='intro';a.oncanplay=()=>{if(audio.current===a&&active.current===track&&desired.current===track&&allowed.current&&volume.current>0&&!document.hidden)play(a);};let backup=false,fallback=false;const key=track;a.onerror=()=>{if(active.current!==key||desired.current!==key||!allowed.current)return;if(key!=='intro'&&!backup){backup=true;a.src='/audio/bgm/'+key+'-backup.mp3';if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key!=='intro'&&!fallback){fallback=true;a.src='/audio/bgm/'+key+'-fallback.wav';if(unlocked.current)start();else if(!document.hidden)play(a);}else{setPlaying(false);setBlocked(true);}};a.src=track==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+track+'.mp3';}
 if(track==='intro'&&introStopped.current){setBlocked(false);return;}if(unlocked.current)start();else if(!document.hidden)play(a);else setBlocked(true);
 },[track,baseTrack,enabled,level,resultDucking]);
 useEffect(()=>{stopNotes();stopResult();stopDrum();},[resultDucking,enabled,level<=0]);
 // Detect stalled playback without depending on a network error event.
 useEffect(()=>{if(!track||track==='intro'||!enabled||level<=0)return;const a=audio.current;if(!a)return;let lastTime=a.currentTime,stalled=0;const timer=window.setInterval(()=>{if(document.hidden||desired.current!==track||active.current!==track){stalled=0;lastTime=a.currentTime;return;}if(!a.paused&&Math.abs(a.currentTime-lastTime)>.03){stalled=0;}else if(++stalled>=4){stalled=0;if(a.readyState<2)a.onerror?.(new Event('error'));else play(a);}lastTime=a.currentTime;},500);return()=>window.clearInterval(timer);},[track,enabled,level]);
 useEffect(()=>{if(resultMedia.current)resultMedia.current.audio.volume=Math.min(1,level);if(drumGain.current)drumGain.current.gain.value=Math.min(1,level*1.35);},[level]);
 const resumePending=useRef<AudioContext|null>(null);const lastMotion=useRef(0);const cue=(name:Cue,offsetSeconds=0):boolean=>{const result=name.startsWith('result');if(!result&&duck.current&&name!=='teamReveal')return false;if(!allowed.current||!unlocked.current||document.hidden||volume.current<=0)return false;if(result&&name!=='resultDrum'&&name!=='resultFinalDrum'){const played=mediaCue(name);if(played!==null)return played;}const c=ctx.current;if(!c||c.state==='closed'){start();return false;}if(c.state!=='running'){if(resumePending.current!==c){resumePending.current=c;void c.resume().catch(()=>{}).finally(()=>{if(resumePending.current===c)resumePending.current=null;});}return false;}if(result||name==='teamReveal')stopNotes();if(name==='resultDrum'||name==='resultFinalDrum'){const original=drumBuffer.current;if(!original){prepareDrum(c);return false;}const buffer=original;stopResult();stopDrum();const offset=Math.max(0,offsetSeconds);if(offset>=buffer.duration)return true;const source=c.createBufferSource(),g=c.createGain();source.buffer=buffer;g.gain.value=Math.min(1,volume.current*1.35);drumGain.current=g;drumSource.current=source;const boost=c.createWaveShaper();boost.curve=drumBoostCurve();boost.oversample='none';source.connect(g);g.connect(boost);boost.connect(c.destination);source.onended=()=>{if(drumSource.current===source)drumSource.current=null;if(drumGain.current===g)drumGain.current=null;source.disconnect();g.disconnect();boost.disconnect();};source.start(0,offset);return true;}if(name==='pop'){const n=Math.ceil(c.sampleRate*.16),b=c.createBuffer(1,n,c.sampleRate),data=b.getChannelData(0);let seed=19731,prev=0;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/2147483648-1,t=i/c.sampleRate;data[i]=(x-.72*prev)*Math.exp(-t*43)*Math.min(1,t/.0015)*.54;prev=x;}const source=c.createBufferSource(),g=c.createGain();source.buffer=b;g.gain.value=volume.current*.95;source.connect(g);g.connect(c.destination);notes.current.add(source);source.onended=()=>{notes.current.delete(source);source.disconnect();g.disconnect();};source.start();return true;}if(['step','swish','land','chime','cardFlip','splash','hit','digit','danceBeat','swap','pop'].includes(name)){const now=performance.now();if(now-lastMotion.current<90)return false;lastMotion.current=now;}for(const [hz,offset,dur] of cueNotes[name]){const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+offset+.005;const counting=['countdown','countdownLast','answerTick','answerHurry','answerFinal'].includes(name);o.type=name==='resultWrong'||name==='resultWin'||name==='eat'||name==='countCheck'||counting?'triangle':'sine';o.frequency.value=hz;if(name==='toss'||name==='swish'||name==='splash')o.frequency.exponentialRampToValueAtTime(hz*1.55,t+dur);if(name==='eat'||name==='land'||name==='hit')o.frequency.exponentialRampToValueAtTime(hz*.65,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume.current*(result?(name==='resultWin'?.095:name==='resultImpact'?.32:.24):name==='teamReveal'?.29:name==='reveal'?.24:name==='countdown'||name==='countdownLast'?.80:name==='answerFinal'?.93:name==='answerHurry'?.85:name==='answerTick'?.77:name==='countCheck'?.46:name==='tick'?.24:.115)),t+.012);if(counting){g.gain.setTargetAtTime(Math.max(.0002,volume.current*.50),t+.014,.025);g.gain.setTargetAtTime(.0001,t+dur-.045,.008);}else g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);notes.current.add(o);if(name==='answerTick'||name==='answerHurry'||name==='answerFinal')answerNotes.current.add(o);o.start(t);o.stop(t+dur+.015);o.onended=()=>{notes.current.delete(o);answerNotes.current.delete(o);o.disconnect();g.disconnect();};}return true;};
 const duckVoice=(_on:boolean)=>{/* Announcer is mixed into the soundtrack; do not duck the orchestra. */};
 const restartIntro=()=>{stopBreath();breathPlayed.current=false;duckVoice(false);introStopped.current=false;welcomeAudio.current?.pause();const a=audio.current;if(a&&desired.current==='intro'){if(a.currentTime>.05){try{a.currentTime=0;}catch{}}start();}};
 const stopIntro=()=>{stopBreath();duckVoice(false);introStopped.current=true;if(desired.current==='intro')audio.current?.pause();};
 // A single quiet breath-shaped noise, routed through the already unlocked sound context.
 const getIntroTime=()=>{const a=audio.current;
  if(!a||desired.current!=='intro'||introStopped.current||a.ended||(a.paused&&a.currentTime<=0))return null;
  const t=a.currentTime,film=t*EDIT_RATE,c=ctx.current;
  if(!breathPlayed.current&&film>=BREATH_EXHALE&&film<BREATH_EXHALE+.16&&!a.paused&&allowed.current&&volume.current>0&&!document.hidden&&c?.state==='running'){
   breathPlayed.current=true;
   try{
    const length=Math.max(.08,(BREATH_END-film)/EDIT_RATE),n=Math.floor(c.sampleRate*length),buffer=c.createBuffer(1,n,c.sampleRate),data=buffer.getChannelData(0);
    let low=0,seed=1751;
    for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;low=.86*low+.14*white;const x=i/Math.max(1,n-1);data[i]=low*Math.pow(Math.sin(Math.PI*x),1.5);}
    const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=buffer;filter.type='bandpass';filter.frequency.value=850;filter.Q.value=.55;gain.gain.value=volume.current*.30;source.connect(filter);filter.connect(gain);gain.connect(c.destination);breathSource.current=source;
    source.onended=()=>{if(breathSource.current===source)breathSource.current=null;source.disconnect();filter.disconnect();gain.disconnect();};source.start();
   }catch{/* Optional effect must never interrupt the opening. */}
  }
  return t;
 };
 return {unlock:start,cue,blocked,playing,restartIntro,stopIntro,getIntroTime,duckVoice,stopAnswerCountdown};
}

