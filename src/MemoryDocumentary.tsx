import { useCallback, useEffect, useRef, useState } from 'react';

type Props = { open: boolean; onClose: () => void };
type Scene = { act: string; title: string; line: string; duration: number };

const videoSources = [
 'https://www.pexels.com/download/video/4553648/',
 'https://www.pexels.com/download/video/5487373/',
 'https://www.pexels.com/download/video/9870990/',
 'https://www.pexels.com/download/video/7677133/',
 'https://www.pexels.com/download/video/8770098/'
];

const scenes: Scene[] = [
 {act:'A FAMILY FILM · 01',title:'우리라는 이름으로',line:'종범, 민주, 소은. 세 사람의 빛으로 시작된 이야기.',duration:5},
 {act:'CHAPTER 01 · OUR HOME',title:'우리의 작은 세계',line:'익숙한 창가의 불빛 아래, 평범한 날들이 추억이 되었습니다.',duration:5},
 {act:'CHAPTER 02 · LITTLE MOMENTS',title:'너의 손을 잡고',line:'작은 손을 잡고 걷고, 함께 웃으며 계절을 건넜습니다.',duration:5},
 {act:'CHAPTER 03 · THE WARMEST PLACE',title:'엄마의 품, 아빠의 미소',line:'소은이가 자라는 동안 우리도 함께 자랐습니다.',duration:5},
 {act:'CHAPTER 04 · A NEW LIGHT',title:'기다림도 사랑이 되어',line:'아직 만나지 못한 작은 별 하나. 우리의 내일을 조용히 밝혀줍니다.',duration:5},
 {act:'EPILOGUE · TOGETHER',title:'우리의 이야기는 계속됩니다',line:'함께 살아가는 사람은 셋. 그리고 만날 날을 기다리는 네 번째 별.',duration:5}
];

export default function MemoryDocumentary({open,onClose}:Props){
 const canvasRef=useRef<HTMLCanvasElement|null>(null);
 const videoRef=useRef<HTMLVideoElement|null>(null);
 const rafRef=useRef<number>(0);
 const startRef=useRef(0);
 const elapsedRef=useRef(0);
 const audioRef=useRef<HTMLAudioElement|null>(null);
 const wakeRef=useRef<any>(null);
 const [started,setStarted]=useState(false);
 const [paused,setPaused]=useState(false);
 const [elapsed,setElapsed]=useState(0);
 const total=scenes.reduce((n,s)=>n+s.duration,0);
 const sceneIndex=(()=>{let t=elapsed;for(let i=0;i<scenes.length;i++){if(t<scenes[i].duration)return i;t-=scenes[i].duration;}return scenes.length-1;})();
 const scene=scenes[sceneIndex];
 const fmt=(n:number)=>{const v=Math.max(0,Math.floor(n));return Math.floor(v/60)+':'+String(v%60).padStart(2,'0');};

 useEffect(()=>{if(!open)return;setStarted(false);setPaused(false);setElapsed(0);elapsedRef.current=0;},[open]);

 const stopAudio=useCallback(()=>{const a=audioRef.current;if(a){a.pause();a.currentTime=0;audioRef.current=null;}},[]);
 const startAudio=useCallback(()=>{if(audioRef.current)return;const a=new Audio('https://incompetech.com/music/royalty-free/mp3-royaltyfree/Eternal%20Hope.mp3');a.loop=true;a.preload='auto';a.volume=.28;audioRef.current=a;void a.play().catch(()=>{});},[]);
 useEffect(()=>{const onFilmStart=()=>startAudio();window.addEventListener('memory-film-start',onFilmStart);return()=>window.removeEventListener('memory-film-start',onFilmStart);},[startAudio]);
 useEffect(()=>{if(!open)return;setStarted(true);setPaused(false);elapsedRef.current=0;startRef.current=performance.now();startAudio();try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}},[open,startAudio]);
 const begin=()=>{startAudio();try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}setStarted(true);setPaused(false);startRef.current=performance.now()-elapsedRef.current*1000;try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}};
 const togglePause=()=>{if(!started)return;if(paused){startRef.current=performance.now()-elapsedRef.current*1000;setPaused(false);void audioRef.current?.play().catch(()=>{});}else{elapsedRef.current=elapsed;setPaused(true);audioRef.current?.pause();}};
 const close=()=>{stopAudio();try{wakeRef.current?.release();}catch{}wakeRef.current=null;try{if(document.fullscreenElement)void document.exitFullscreen();}catch{}onClose();};
 useEffect(()=>{if(!open||!started||paused)return;let last=0;const tick=(now:number)=>{if(now-last>80){const t=Math.min(total,(now-startRef.current)/1000);elapsedRef.current=t;setElapsed(t);last=now;if(audioRef.current){const remaining=total-t;audioRef.current.volume=Math.min(.28,Math.max(0,remaining/2*.28));}if(t>=total){setPaused(true);stopAudio();return;}}rafRef.current=requestAnimationFrame(tick);};rafRef.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(rafRef.current);},[open,started,paused,total,stopAudio]);

 useEffect(()=>{if(!open||!started)return;const video=videoRef.current;if(!video)return;if(sceneIndex===0){video.pause();return;}if(paused){video.pause();return;}try{video.currentTime=0;}catch{}void video.play().catch(()=>{});},[open,started,paused,sceneIndex]);
 
 useEffect(()=>()=>{stopAudio();try{wakeRef.current?.release();}catch{}},[stopAudio]);
 if(!open)return null;
 return <div className="doc-root" role="dialog" aria-modal="true" aria-label="우리라는 이름으로"><canvas ref={canvasRef} className="doc-canvas"/><video key={sceneIndex} ref={videoRef} className={sceneIndex===0?'doc-live-footage is-hidden':'doc-live-footage'} src={sceneIndex===0?undefined:videoSources[sceneIndex-1]} muted playsInline preload="auto"/>{!started?<div className="doc-intro"><div className="doc-stars">✦　✧　✦　✧</div><div className="doc-overline">A FAMILY STORY · 2026</div><h1>우리라는 이름으로</h1><p>종범 · 민주 · 소은</p><div className="doc-rule"/><span className="doc-note">세 사람의 오늘, 그리고 태어날 아기를 기다리는 네 번째 별.</span><button className="doc-start" onClick={begin}>▶　이야기 시작하기</button><button className="doc-exit" onClick={close}>돌아가기</button><small>30초 시네마틱 단편영화</small><small className="doc-revision">최종 수정 · 2026.12.12 11:54 KST</small></div>:<><div className="doc-top"><span>2026 · OUR FAMILY FILM</span><button onClick={close} aria-label="닫기">✕</button></div><div className={`doc-copy doc-copy-minimal ${sceneIndex===0?'doc-opening-caption':''}`} style={{position:'absolute',left:'10%',right:'10%',top:'auto',bottom:'17%',pointerEvents:'none',textShadow:'0 2px 18px rgba(0,0,0,.9)'}}><div className="doc-act" style={{letterSpacing:'.22em',fontSize:'clamp(10px,1.3vw,13px)',color:'#e8c99b',marginBottom:'14px'}}>{scene.act}</div><h2 key={scene.title} style={{fontFamily:'Georgia,serif',fontWeight:500,fontSize:'clamp(27px,4.2vw,50px)',lineHeight:1.2,color:'#fff7e9',margin:'0 0 14px',animation:'docFadeIn 1.2s ease both'}}>{scene.title}</h2><p key={scene.line} style={{fontSize:'clamp(13px,1.55vw,17px)',lineHeight:1.8,color:'rgba(255,245,230,.88)',maxWidth:'760px',margin:'0',animation:'docFadeIn 1.8s ease both'}}>{scene.line}</p></div><div className="doc-controls"><div className="doc-progress"><i style={{width:(elapsed/total*100)+'%'}}/></div><div className="doc-control-row"><span>{fmt(elapsed)} / {fmt(total)}</span><div><button onClick={()=>{if(elapsed>=total){elapsedRef.current=0;startRef.current=performance.now();setElapsed(0);setPaused(false);startAudio();}else togglePause();}}>{paused?(elapsed>=total?'처음부터 다시 보기':'계속 재생'):'일시정지'}</button><button onClick={close}>끝내기</button></div></div></div>{elapsed>=total&&<div className="doc-end"><div>✦</div><h2>세 사람의 오늘, 네 번째 별의 내일.</h2><p>우리의 우주는 조금 더 넓어집니다.</p><small>Music: Eternal Hope · Kevin MacLeod · CC BY 3.0 · Footage: Pexels</small><button onClick={close}>플레이룸으로 돌아가기</button></div>}</>}</div>;
}
