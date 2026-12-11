import { useCallback, useEffect, useRef, useState } from 'react';

type Props = { open: boolean; onClose: () => void };
type Scene = { act: string; title: string; line: string; image: string; duration: number; tint: string };

const scenes: Scene[] = [
 {act:'기 · 봄날의 시작',title:'네 사람의 이름으로',line:'2026년의 봄. 우리 가족의 이야기는 네 사람의 이름을 품고 시작됐습니다.',image:'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#f4c98b'},
 {act:'기 · 봄날의 시작',title:'우리의 작은 우주',line:'아빠 종범, 엄마 민주, 씩씩하게 자라는 소은이. 그리고 아직 만나지 못한 찰떡이.',image:'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#b5c9e8'},
 {act:'승 · 바쁜 하루의 온도',title:'아침은 아빠와 함께',line:'아빠는 소은이의 손을 잡고 등원길을 나섭니다. 하루의 시작을 함께하는 마음으로.',image:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#f4c98b'},
 {act:'승 · 바쁜 하루의 온도',title:'저녁은 엄마와 함께',line:'엄마는 회사 일과 하루의 피로를 안고도 소은이를 따뜻하게 맞이했습니다.',image:'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#e7b8a2'},
 {act:'승 · 바쁜 하루의 온도',title:'조금씩, 씩씩하게',line:'말도 잘하고, 약속도 지키고. 소은이는 어느새 자기만의 속도로 훌쩍 자랐습니다.',image:'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#f1d49a'},
 {act:'승 · 바쁜 하루의 온도',title:'함께 본 반짝이는 세상',line:'영화관의 커다란 화면도, 뮤지컬 무대의 반짝임도 우리 가족의 즐거운 추억이 됐습니다.',image:'https://images.unsplash.com/photo-1489599849927-2ee91c63baee?w=w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#c8b6ed'},
 {act:'전 · 또 하나의 기적',title:'6월, 찾아온 작은 소식',line:'6월. 우리에게 아주 소중한 소식이 찾아왔습니다. 엄마의 배 속에 찰떡이가 함께하기 시작했습니다.',image:'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=2200&auto=format&fit=crop&q=85',duration:10,tint:'#e7b8c7'},
 {act:'전 · 또 하나의 기적',title:'소은이의 빛나는 무대',line:'동시 발표회에서 씩씩하게 자기 이야기를 들려준 소은이. 그 모습이 참 대견했습니다.',image:'https://images.unsplash.com/photo-1503095396549-807759245b35?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#d8b6e8'},
 {act:'전 · 또 하나의 기적',title:'서로의 하루를 견디며',line:'아빠는 새로운 업무로 더 바빠졌고, 엄마는 임신 중에도 회사와 육아를 함께 해냈습니다.',image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=2200&auto=format&fit=crop&q=85',duration:9,tint:'#b6c8dc'},
 {act:'결 · 사랑은 계속됩니다',title:'정말 고생 많았어요',line:'완벽하지 않아도 괜찮았던 한 해. 서로를 믿고 하루하루를 살아낸 우리 모두, 정말 수고했어요.',image:'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=2200&auto=format&fit=crop&q=85',duration:10,tint:'#edc89d'},
 {act:'결 · 사랑은 계속됩니다',title:'우리 가족의 내일',line:'찰떡이가 태어나면 우리의 우주는 더 커지겠지. 네 사람에서 다섯 사람으로, 사랑도 더 깊어지겠지.',image:'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=2200&auto=format&fit=crop&q=85',duration:10,tint:'#e9c5b7'},
 {act:'결 · 사랑은 계속됩니다',title:'사랑하고, 행복하고, 건강하자',line:'2026년 우리 가족 이야기. 앞으로도 서로의 편이 되어주며 오래오래 사랑하고 행복하고 건강하자.',image:'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=2200&auto=format&fit=crop&q=85',duration:12,tint:'#f5d7a2'}
];

export default function MemoryDocumentary({open,onClose}:Props){
 const canvasRef=useRef<HTMLCanvasElement|null>(null);
 const imagesRef=useRef<(HTMLImageElement|null)[]>([]);
 const rafRef=useRef<number>(0);
 const startRef=useRef(0);
 const elapsedRef=useRef(0);
 const audioRef=useRef<{ctx:AudioContext;master:GainNode;osc:OscillatorNode[]}|null>(null);
 const wakeRef=useRef<any>(null);
 const [started,setStarted]=useState(false);
 const [paused,setPaused]=useState(false);
 const [elapsed,setElapsed]=useState(0);
 const [loaded,setLoaded]=useState(0);
 const total=scenes.reduce((n,s)=>n+s.duration,0);
 const sceneIndex=(()=>{let t=elapsed;for(let i=0;i<scenes.length;i++){if(t<scenes[i].duration)return i;t-=scenes[i].duration;}return scenes.length-1;})();
 const scene=scenes[sceneIndex];
 const fmt=(n:number)=>{const v=Math.max(0,Math.floor(n));return Math.floor(v/60)+':'+String(v%60).padStart(2,'0');};

 useEffect(()=>{if(!open)return;setStarted(false);setPaused(false);setElapsed(0);elapsedRef.current=0;setLoaded(0);imagesRef.current=scenes.map(s=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>setLoaded(v=>v+1);im.onerror=()=>setLoaded(v=>v+1);im.src=s.image;return im;});return()=>{imagesRef.current=[];};},[open]);

 const stopAudio=useCallback(()=>{const a=audioRef.current;if(a){try{a.master.gain.setTargetAtTime(0,a.ctx.currentTime,.2);window.setTimeout(()=>{void a.ctx.close();},700);}catch{}audioRef.current=null;}},[]);
 const startAudio=useCallback(()=>{if(audioRef.current)return;const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!Ctx)return;const ctx:AudioContext=new Ctx();const master=ctx.createGain();master.gain.value=.0001;master.connect(ctx.destination);master.gain.setTargetAtTime(.13,ctx.currentTime,2);const osc:OscillatorNode[]=[];[130.81,164.81,196,261.63].forEach((f,i)=>{const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.value=f;o.detune.value=(i-1.5)*3;g.gain.value=i===0?.24:.12;o.connect(g);g.connect(master);o.start();osc.push(o);});audioRef.current={ctx,master,osc};},[]);
 const begin=()=>{startAudio();try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}setStarted(true);setPaused(false);startRef.current=performance.now()-elapsedRef.current*1000;try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}};
 const togglePause=()=>{if(!started)return;if(paused){startRef.current=performance.now()-elapsedRef.current*1000;setPaused(false);audioRef.current?.master.gain.setTargetAtTime(.13,audioRef.current.ctx.currentTime,1);}else{elapsedRef.current=elapsed;setPaused(true);audioRef.current?.master.gain.setTargetAtTime(.0001,audioRef.current.ctx.currentTime,.3);}};
 const close=()=>{stopAudio();try{wakeRef.current?.release();}catch{}wakeRef.current=null;try{if(document.fullscreenElement)void document.exitFullscreen();}catch{}onClose();};
 useEffect(()=>{if(!open||!started||paused)return;let last=0;const tick=(now:number)=>{if(now-last>80){const t=Math.min(total,(now-startRef.current)/1000);elapsedRef.current=t;setElapsed(t);last=now;if(t>=total){setPaused(true);stopAudio();return;}}rafRef.current=requestAnimationFrame(tick);};rafRef.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(rafRef.current);},[open,started,paused,total,stopAudio]);

 useEffect(()=>{if(!open||!started)return;const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;let alive=true;const draw=(now:number)=>{if(!alive)return;const dpr=Math.min(2,window.devicePixelRatio||1);const portrait=window.matchMedia('(orientation: portrait)').matches;const w=portrait?window.innerHeight:window.innerWidth,h=portrait?window.innerWidth:window.innerHeight;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);const idx=sceneIndex;let t=elapsed;for(let i=0;i<idx;i++)t-=scenes[i].duration;const sc=scenes[idx];const p=Math.max(0,Math.min(1,t/sc.duration));const im=imagesRef.current[idx];ctx.fillStyle='#080b18';ctx.fillRect(0,0,w,h);if(im?.complete&&im.naturalWidth){const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)*(1+.12*p);const iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;const drift=(p-.5)*Math.min(w,h)*.08;const x=(w-iw)/2-drift;const y=(h-ih)/2+drift*.45;ctx.globalAlpha=1;ctx.drawImage(im,x,y,iw,ih);}else{const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1a2944');g.addColorStop(1,'#6b4d62');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}const wash=ctx.createLinearGradient(0,0,0,h);wash.addColorStop(0,'rgba(5,8,20,.12)');wash.addColorStop(.48,'rgba(5,8,20,.08)');wash.addColorStop(1,'rgba(5,8,20,.82)');ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);const vg=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.18,w/2,h/2,Math.max(w,h)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.58)');ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
 for(let i=0;i<55;i++){const x=(i*137.5+Math.sin(now*.0002+i)*18)%w;const y=(i*83.7+now*.008*(i%3+1))%h;ctx.fillStyle='rgba(255,244,218,'+(.12+.25*(.5+.5*Math.sin(now*.001+i)))+')';ctx.beginPath();ctx.arc(x,y,(i%3)*.45+.5,0,Math.PI*2);ctx.fill();}
 if(idx>=9){for(let i=0;i<45;i++){const x=(i*97+Math.sin(now*.0004+i)*30+now*.012)%w;const y=(i*61+now*.025*(i%4+1))%h;ctx.fillStyle='rgba(255,250,240,.65)';ctx.beginPath();ctx.arc(x,y,1.1+(i%3)*.5,0,Math.PI*2);ctx.fill();}}
 rafRef.current=requestAnimationFrame(draw);};rafRef.current=requestAnimationFrame(draw);return()=>{alive=false;cancelAnimationFrame(rafRef.current);};},[open,started,sceneIndex,elapsed]);
 useEffect(()=>()=>{stopAudio();try{wakeRef.current?.release();}catch{}},[stopAudio]);
 if(!open)return null;
 return <div className="doc-root" role="dialog" aria-modal="true" aria-label="2026 사랑하는 우리 가족 이야기"><canvas ref={canvasRef} className="doc-canvas"/>{!started?<div className="doc-intro"><div className="doc-stars">✦　✧　✦</div><div className="doc-overline">A FAMILY DOCUMENTARY · 2026</div><h1>2026 사랑하는<br/>우리 가족 이야기</h1><p>종범 · 민주 · 소은 · 그리고 찰떡이</p><div className="doc-rule"/><span className="doc-note">우리의 평범한 날들이 모여, 가장 특별한 이야기가 되었습니다.</span><button className="doc-start" onClick={begin}>▶　이야기 시작하기</button><button className="doc-exit" onClick={close}>돌아가기</button><small>이미지 준비 {loaded}/{scenes.length}</small></div>:<><div className="doc-top"><span>2026 · OUR FAMILY STORY</span><button onClick={close} aria-label="닫기">✕</button></div><div className="doc-copy"><div className="doc-act">{scene.act}</div><h2 key={scene.title}>{scene.title}</h2><p key={scene.line}>{scene.line}</p></div><div className="doc-controls"><div className="doc-progress"><i style={{width:(elapsed/total*100)+'%'}}/></div><div className="doc-control-row"><span>{fmt(elapsed)} / {fmt(total)}</span><div><button onClick={togglePause}>{paused?(elapsed>=total?'다시 보기':'계속 재생'):'일시정지'}</button><button onClick={close}>끝내기</button></div></div></div>{elapsed>=total&&<div className="doc-end"><div>✦</div><h2>우리 가족이라서 고맙습니다.</h2><p>사랑하고, 행복하고, 건강하자.</p><button onClick={close}>플레이룸으로 돌아가기</button></div>}</>}</div>;
}
