import {useEffect,useRef,useState} from 'react';
import {TRACKS,holidayProfile,holidayFile,type MotionCue} from './holidayDesign';
export {TRACKS} from './holidayDesign';
type Track=keyof typeof TRACKS|'intro';
type Cue=MotionCue|'resultDrum'|'resultImpact'|'resultWrong'|'resultWin'|'countdown'|'countdownLast'|'click'|'start'|'answer'|'tick'|'reveal'|'correct'|'finish'|'toss'|'eat'|'swap'|'submit'|'pop';
const INTRO_TRACK_URL='/audio/bgm/v14/intro.wav';
const ROOT='https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
export const remoteTrack=(k:keyof typeof TRACKS)=>ROOT+encodeURIComponent(holidayFile(k))+'.mp3';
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
const cueNotes:Record<Cue,[number,number,number][]>={step:[[112,0,.07]],swish:[[350,0,.12]],land:[[90,0,.15]],chime:[[784,0,.12],[1047,.09,.10]],cardFlip:[[550,0,.045],[290,.04,.055]],splash:[[210,0,.08],[390,.055,.09]],hit:[[120,0,.10],[420,.02,.10]],digit:[[660,0,.065]],danceBeat:[[140,0,.09],[440,.035,.08]],resultDrum:[[105,0,.10],[120,.18,.10],[135,.35,.10],[150,.51,.10],[165,.65,.10],[180,.79,.10]],resultImpact:[[100,0,.30],[220,0,.26],[440,.04,.40]],resultWrong:[[392,0,.22],[349,.25,.22],[262,.50,.24],[196,.76,.48]],resultWin:[[392,0,.20],[523,.22,.20],[659,.44,.22],[784,.68,.28],[1047,1,.55],[523,1,.55],[659,1,.55],[784,1,.55],[1047,1.7,.65],[784,1.7,.65],[1319,1.7,.65]],countdown:[[740,0,.16]],countdownLast:[[1047,0,.20]],click:[[660,0,.065]],start:[[392,0,.12],[523,.12,.12],[659,.24,.12],[784,.36,.26]],answer:[[523,0,.13],[784,.15,.25]],tick:[[880,0,.075]],reveal:[[330,0,.10],[494,.11,.10],[659,.22,.12],[880,.35,.35]],correct:[[523,0,.12],[659,.13,.12],[784,.26,.14],[1047,.41,.35]],finish:[[392,0,.16],[523,.17,.16],[659,.34,.16],[784,.51,.42]],toss:[[330,0,.15],[660,.08,.17]],eat:[[170,0,.07],[130,.12,.065]],swap:[[245,0,.10],[330,.07,.12]],submit:[[660,0,.08],[880,.09,.16]],pop:[[220,0,.07],[480,0,.045]]};
export function useShowSound(track:Track|null,level:number,enabled:boolean,resultDucking=false){
 const audio=useRef<HTMLAudioElement|null>(null),ctx=useRef<AudioContext|null>(null),active=useRef<Track|null>(null),desired=useRef<Track|null>(track),volume=useRef(level),allowed=useRef(enabled),unlocked=useRef(false),introStopped=useRef(true),[blocked,setBlocked]=useState(false),[playing,setPlaying]=useState(false);
 const duck=useRef(resultDucking),notes=useRef(new Set<OscillatorNode>());duck.current=resultDucking;
 const stopNotes=()=>{for(const o of notes.current){try{o.stop();}catch{}}notes.current.clear();};
 const bgmVolume=(level:number,t:Track|null)=>Math.min(1,level*(t==='intro'?.78:.32)*(duck.current?.15:1));
 desired.current=track;volume.current=level;allowed.current=enabled;
 const play=(a:HTMLAudioElement)=>{if(desired.current==='intro'&&introStopped.current)return;if(!a.paused&&!a.ended)return;void a.play().then(()=>{if(audio.current===a&&!a.paused){setPlaying(true);setBlocked(false);}}).catch(()=>{if(audio.current===a&&a.paused){setPlaying(false);setBlocked(true);}});};
 const start=(force=false)=>{unlocked.current=true;if(force){allowed.current=true;if(volume.current<=0)volume.current=.65;}if(!allowed.current||volume.current<=0||document.hidden)return;try{const C=window.AudioContext||(window as any).webkitAudioContext;if(C){if(!ctx.current||ctx.current.state==='closed')ctx.current=new C();void ctx.current?.resume().catch(()=>{});}}catch{}
 const a=audio.current;if(a&&desired.current){if(desired.current==='intro'&&introStopped.current)return;a.volume=bgmVolume(volume.current,desired.current);if(!a.getAttribute('src'))a.src=desired.current==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+desired.current+'.mp3';play(a);}};
 useEffect(()=>{const a=new Audio();a.loop=true;a.preload='auto';audio.current=a;const onPlaying=()=>{if(audio.current===a){setPlaying(true);setBlocked(false);}};const onPause=()=>{if(audio.current===a)setPlaying(false);};a.addEventListener('playing',onPlaying);a.addEventListener('pause',onPause);a.addEventListener('ended',onPause);
 const unlock=()=>start();const visibility=()=>{if(document.hidden){a.pause();stopNotes();}else if(unlocked.current)start();else if(desired.current&&allowed.current&&volume.current>0)play(a);};
 document.addEventListener('pointerdown',unlock);document.addEventListener('touchend',unlock);document.addEventListener('click',unlock);document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',visibility);const hide=()=>{a.pause();stopNotes();};window.addEventListener('pagehide',hide);
 return()=>{document.removeEventListener('pointerdown',unlock);document.removeEventListener('touchend',unlock);document.removeEventListener('click',unlock);document.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);a.removeEventListener('playing',onPlaying);a.removeEventListener('pause',onPause);a.removeEventListener('ended',onPause);a.pause();a.onerror=null;a.removeAttribute('src');a.load();audio.current=null;active.current=null;stopNotes();const old=ctx.current;ctx.current=null;void old?.close().catch(()=>{});};},[]);
 useEffect(()=>{const a=audio.current;if(!a)return;if(!enabled||!track||level<=0){a.pause();active.current=null;setPlaying(false);setBlocked(false);return;}
 a.volume=bgmVolume(level,track);if(active.current!==track){a.pause();setPlaying(false);active.current=track;a.loop=track!=='intro';let fallback=false,remote=false,holidayFallback=false;const key=track;a.onerror=()=>{if(active.current!==key)return;if(key!=='intro'&&!remote){remote=true;a.src=remoteTrack(key);if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key!=='intro'&&!holidayFallback&&key!=='holidayShow'){holidayFallback=true;a.src='/audio/bgm/holidayShow.mp3';if(unlocked.current)start();else if(!document.hidden)play(a);}else if(key!=='intro'&&!fallback){fallback=true;a.src='/audio/bgm/lobby-fallback.wav';if(unlocked.current)start();else if(!document.hidden)play(a);}else{setPlaying(false);setBlocked(true);}};a.src=track==='intro'?INTRO_TRACK_URL:'/audio/bgm/'+track+'.mp3';}
 if(track==='intro'&&introStopped.current){setBlocked(false);return;}if(unlocked.current)start();else if(!document.hidden)play(a);else setBlocked(true);
 },[track,enabled,level,resultDucking]);
 useEffect(()=>{stopNotes();},[resultDucking,enabled,level<=0]);
 const lastMotion=useRef(0);const cue=(name:Cue)=>{const result=name.startsWith('result');if(duck.current!==result)return;if(!allowed.current||!unlocked.current||document.hidden||volume.current<=0)return;const c=ctx.current;if(!c||c.state!=='running')return;if(result)stopNotes();if(['step','swish','land','chime','cardFlip','splash','hit','digit','danceBeat','swap','pop'].includes(name)){const now=performance.now();if(now-lastMotion.current<90)return;lastMotion.current=now;}for(const [hz,offset,dur] of cueNotes[name]){const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+offset+.005;o.type=name==='resultDrum'||name==='resultWrong'||name==='resultWin'?'triangle':name==='eat'?'triangle':'sine';o.frequency.value=hz;if(name==='toss'||name==='swish'||name==='splash')o.frequency.exponentialRampToValueAtTime(hz*1.55,t+dur);if(name==='eat'||name==='pop'||name==='land'||name==='hit')o.frequency.exponentialRampToValueAtTime(hz*.65,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume.current*(result?(name==='resultWin'?.095:.24):name==='countdown'||name==='countdownLast'?.36:.115)),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);notes.current.add(o);o.start(t);o.stop(t+dur+.015);o.onended=()=>{notes.current.delete(o);o.disconnect();g.disconnect();};}};
 const duckVoice=(_on:boolean)=>{/* Announcer is mixed into the soundtrack; do not duck the orchestra. */};
 const restartIntro=()=>{duckVoice(false);introStopped.current=false;const a=audio.current;if(a&&desired.current==='intro'){if(a.currentTime>.05){try{a.currentTime=0;}catch{}}start();}};
 const stopIntro=()=>{duckVoice(false);introStopped.current=true;if(desired.current==='intro')audio.current?.pause();};
 const getIntroTime=()=>{const a=audio.current;return a&&desired.current==='intro'&&!introStopped.current&&!a.ended&&(!a.paused||a.currentTime>0)?a.currentTime:null;};
 return {unlock:start,cue,blocked,playing,restartIntro,stopIntro,getIntroTime,duckVoice};
}
