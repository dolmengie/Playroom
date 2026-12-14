import {useEffect,useRef,useState} from 'react';
import {BREATH_EXHALE,BREATH_END,EDIT_RATE} from './HeroBlocking';
import {TRACKS,holidayProfile,holidayFile,type MotionCue} from './holidayDesign';
export {TRACKS} from './holidayDesign';
type Track=keyof typeof TRACKS|'intro';
type Cue=MotionCue|'teamReveal'|'resultDrum'|'resultImpact'|'resultWrong'|'resultWin'|'countdown'|'countdownLast'|'click'|'start'|'answer'|'tick'|'reveal'|'correct'|'finish'|'toss'|'eat'|'swap'|'submit'|'pop';
const INTRO_TRACK_URL='/audio/bgm/v19/intro.wav';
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
 // Keep the same bright game track through question, answer and replay; no mood drop or restart.
 if(phase==='ANSWERING')return holidayProfile(id).track;
 if(['TEAM_REVEAL','TEAM_CONFIRMED'].includes(phase||''))return 'holidayShow';
 return holidayProfile(id).track;
}
const cueNotes:Record<Cue,[number,number,number][]>={step:[[112,0,.07]],swish:[[350,0,.12]],land:[[90,0,.15]],chime:[[784,0,.12],[1047,.09,.10]],cardFlip:[[550,0,.045],[290,.04,.055]],splash:[[210,0,.08],[390,.055,.09]],hit:[[120,0,.10],[420,.02,.10]],digit:[[660,0,.065]],danceBeat:[[140,0,.09],[440,.035,.08]],teamReveal:[[196,0,.16],[294,.13,.18],[392,.27,.19],[587,.44,.28],[784,.66,.48],[392,.66,.48]],resultDrum:[[105,0,.10],[120,.18,.10],[135,.35,.10],[150,.51,.10],[165,.65,.10],[180,.79,.10],[185,.97,.12],[190,1.15,.12],[195,1.33,.12],[205,1.51,.12],[215,1.69,.10],[230,1.79,.10]],resultImpact:[[100,0,.32],[220,0,.30],[440,.04,.43]],resultWrong:[[392,0,.22],[349,.25,.22],[262,.50,.24],[196,.76,.48]],resultWin:[[392,0,.20],[523,.22,.20],[659,.44,.22],[784,.68,.28],[1047,1,.55],[523,1,.55],[659,1,.55],[784,1,.55],[1047,1.7,.65],[784,1.7,.65],[1319,1.7,.65]],countdown:[[740,0,.16]],countdownLast:[[1047,0,.20]],click:[[660,0,.065]],start:[[392,0,.12],[523,.12,.12],[659,.24,.12],[784,.36,.26]],answer:[[523,0,.13],[784,.15,.25]],tick:[[880,0,.075]],reveal:[[330,0,.10],[494,.11,.10],[659,.22,.12],[880,.35,.35]],correct:[[523,0,.12],[659,.13,.12],[784,.26,.14],[1047,.41,.35]],finish:[[392,0,.16],[523,.17,.16],[659,.34,.16],[784,.51,.42]],toss:[[330,0,.15],[660,.08,.17]],eat:[[170,0,.07],[130,.12,.065]],swap:[[245,0,.10],[330,.07,.12]],submit:[[660,0,.08],[880,.09,.16]],pop:[[220,0,.07],[480,0,.045]]};
export function useShowSound(track:Track|null,level:number,enabled:boolean,resultDucking=false){
 const audio=useRef<HTMLAudioElement|null>(null),ctx=useRef<AudioContext|null>(null),active=useRef<Track|null>(null),desired=useRef<Track|null>(track),volume=useRef(level),allowed=useRef(enabled),unlocked=useRef(false),introStopped=useRef(true),[blocked,setBlocked]=useState(false),[playing,setPlaying]=useState(false);
 const welcomeAudio=useRef<HTMLAudioElement|null>(null);
 const breathPlayed=useRef(false),breathSource=useRef<AudioBufferSourceNode|null>(null);
 const duck=useRef(resultDucking),notes=useRef(new Set<OscillatorNode>());duck.current=resultDucking;
 const stopBreath=()=>{const s=breathSource.current;breathSource.current=null;if(s){try{s.stop();}catch{}s.disconnect();}};
 const stopNotes=()=>{stopBreath();for(const o of notes.current){try{o.stop();}catch{}}notes.current.clear();};
 const bgmVolume=(level:number,t:Track|null)=>Math.min(1,level*(t==='intro'?.78:.32)*(duck.current?.15:1));
 desired.current=track;volume.current=level;allowed.current=enabled;
 const play=(a:HTMLAudioElement)=>{if(desired.current==='intro'&&introStopped.current)return;if(!a.paused&&!a.ended)return;void a.play().then(()=>{if(audio.current===a&&!a.paused){setPlaying(true);setBlocked(false);}}).catch(()=>{if(audio.current===a&&a.paused){setPlaying(false);setBlocked(true);}});};
 const playWelcome=()=>{const a=welcomeAudio.current;if(!a||desired.current!=='intro'||!introStopped.current||!allowed.current||volume.current<=0||document.hidden)return;a.volume=volume.current*.32;if(!a.paused)return;void a.play().catch(()=>{});};
 const start=(force=false)=>{unlocked.current=true;if(force){allowed.current=true;if(volume.current<=0)volume.current=.65;}if(!allowed.current||volume.current<=0||document.hidden)return;try{const C=window.AudioContext||(window as any).webkitAudioContext;if(C){if(!ctx.current||ctx.current.state==='closed')ctx.current=new C();void ctx.current?.resume().catch(()=>{});}}catch{}
 const a=audio.current;if(a&&desired.current){if(desired.current==='intro'&&introStopped.current){playWelcome();return;}a.volume=bgmVolume(volume.current,desired.current);if(!a.getAttribute('src'))a.src=desired.current==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+desired.current+'.mp3';play(a);}};
 useEffect(()=>{const a=new Audio('/audio/bgm/holidayLobby.mp3');a.preload='auto';a.loop=true;welcomeAudio.current=a;const alternatives=[remoteTrack('holidayLobby'),LOBBY_MIRROR,'/audio/bgm/holidayShow.mp3','/audio/bgm/lobby-fallback.wav'];let attempt=0;a.onerror=()=>{if(attempt<alternatives.length){a.src=alternatives[attempt++];playWelcome();}};playWelcome();return()=>{a.onerror=null;a.pause();a.removeAttribute('src');a.load();welcomeAudio.current=null;};},[]);
 useEffect(()=>{const a=welcomeAudio.current;if(!a)return;if(track==='intro'&&introStopped.current&&enabled&&level>0){a.volume=level*.32;playWelcome();}else{a.pause();}},[track,enabled,level]);
 useEffect(()=>{const a=new Audio();a.loop=true;a.preload='auto';audio.current=a;const onPlaying=()=>{if(audio.current===a){setPlaying(true);setBlocked(false);}};const onPause=()=>{if(audio.current===a)setPlaying(false);};a.addEventListener('playing',onPlaying);a.addEventListener('pause',onPause);a.addEventListener('ended',onPause);
 const unlock=()=>start();const visibility=()=>{if(document.hidden){a.pause();welcomeAudio.current?.pause();stopNotes();}else if(desired.current==='intro'&&introStopped.current)playWelcome();else if(unlocked.current)start();else if(desired.current&&allowed.current&&volume.current>0)play(a);};
 document.addEventListener('pointerdown',unlock);document.addEventListener('touchend',unlock);document.addEventListener('click',unlock);document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',visibility);const hide=()=>{a.pause();welcomeAudio.current?.pause();stopNotes();};window.addEventListener('pagehide',hide);
 return()=>{document.removeEventListener('pointerdown',unlock);document.removeEventListener('touchend',unlock);document.removeEventListener('click',unlock);document.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);a.removeEventListener('playing',onPlaying);a.removeEventListener('pause',onPause);a.removeEventListener('ended',onPause);a.pause();a.onerror=null;a.removeAttribute('src');a.load();audio.current=null;active.current=null;stopNotes();const old=ctx.current;ctx.current=null;void old?.close().catch(()=>{});};},[]);
 useEffect(()=>{const a=audio.current;if(!a)return;if(!enabled||!track||level<=0){a.pause();active.current=null;setPlaying(false);setBlocked(false);return;}
 a.volume=bgmVolume(level,track);if(active.current!==track){a.pause();setPlaying(false);active.current=track;a.loop=track!=='intro';let fallback=false,remote=false,holidayFallback=false,lobbyMirror=false;const key=track;a.onerror=()=>{if(active.current!==key)return;if(key!=='intro'&&!remote){remote=true;a.src=remoteTrack(key);if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key==='holidayLobby'&&!lobbyMirror){lobbyMirror=true;a.src=LOBBY_MIRROR;if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key!=='intro'&&!holidayFallback&&key!=='holidayShow'){holidayFallback=true;a.src='/audio/bgm/holidayShow.mp3';if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key!=='intro'&&!fallback){fallback=true;a.src='/audio/bgm/lobby-fallback.wav';if(unlocked.current)start();else if(!document.hidden)play(a);}else{setPlaying(false);setBlocked(true);}};a.src=track==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+track+'.mp3';}
 if(track==='intro'&&introStopped.current){setBlocked(false);return;}if(unlocked.current)start();else if(!document.hidden)play(a);else setBlocked(true);
 },[track,enabled,level,resultDucking]);
 useEffect(()=>{stopNotes();},[resultDucking,enabled,level<=0]);
 const resumePending=useRef<AudioContext|null>(null);const lastMotion=useRef(0);const cue=(name:Cue):boolean=>{const result=name.startsWith('result');if(duck.current!==result)return false;if(!allowed.current||!unlocked.current||document.hidden||volume.current<=0)return false;const c=ctx.current;if(!c||c.state==='closed'){start();return false;}if(c.state!=='running'){if(resumePending.current!==c){resumePending.current=c;void c.resume().catch(()=>{}).finally(()=>{if(resumePending.current===c)resumePending.current=null;});}return false;}if(result||name==='teamReveal')stopNotes();if(['step','swish','land','chime','cardFlip','splash','hit','digit','danceBeat','swap','pop'].includes(name)){const now=performance.now();if(now-lastMotion.current<90)return false;lastMotion.current=now;}for(const [hz,offset,dur] of cueNotes[name]){const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+offset+.005;o.type=name==='resultDrum'||name==='resultWrong'||name==='resultWin'?'triangle':name==='eat'?'triangle':'sine';o.frequency.value=hz;if(name==='toss'||name==='swish'||name==='splash')o.frequency.exponentialRampToValueAtTime(hz*1.55,t+dur);if(name==='eat'||name==='pop'||name==='land'||name==='hit')o.frequency.exponentialRampToValueAtTime(hz*.65,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume.current*(result?(name==='resultWin'?.095:name==='resultDrum'?.34:name==='resultImpact'?.32:.24):name==='teamReveal'?.29:name==='reveal'?.24:name==='countdown'||name==='countdownLast'?.36:.115)),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);notes.current.add(o);o.start(t);o.stop(t+dur+.015);o.onended=()=>{notes.current.delete(o);o.disconnect();g.disconnect();};}return true;};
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
 return {unlock:start,cue,blocked,playing,restartIntro,stopIntro,getIntroTime,duckVoice};
}
