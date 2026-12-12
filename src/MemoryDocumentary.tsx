import { useCallback, useEffect, useRef, useState } from 'react';

type Props = { open: boolean; onClose: () => void };
type Scene = { act: string; title: string; line: string; image: string; duration: number; tint: string };

const scenes: Scene[] = [
 {act:'기 · 봄날의 시작',title:'네 사람의 이름으로',line:'2026년의 봄. 우리 가족의 이야기는 네 사람의 이름을 품고 시작됐습니다.',image:'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#f4c98b'},
 {act:'기 · 봄날의 시작',title:'우리의 작은 우주',line:'아빠 종범, 엄마 민주, 씩씩하게 자라는 소은이. 그리고 아직 만나지 못한 찰떡이.',image:'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#b5c9e8'},
 {act:'승 · 바쁜 하루의 온도',title:'아침은 아빠와 함께',line:'아빠는 소은이의 손을 잡고 등원길을 나섭니다. 하루의 시작을 함께하는 마음으로.',image:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#f4c98b'},
 {act:'승 · 바쁜 하루의 온도',title:'저녁은 엄마와 함께',line:'엄마는 회사 일과 하루의 피로를 안고도 소은이를 따뜻하게 맞이했습니다.',image:'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#e7b8a2'},
 {act:'승 · 바쁜 하루의 온도',title:'조금씩, 씩씩하게',line:'말도 잘하고, 약속도 지키고. 소은이는 어느새 자기만의 속도로 훌쩍 자랐습니다.',image:'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#f1d49a'},
 {act:'승 · 바쁜 하루의 온도',title:'함께 본 반짝이는 세상',line:'영화관의 커다란 화면도, 뮤지컬 무대의 반짝임도 우리 가족의 즐거운 추억이 됐습니다.',image:'https://images.unsplash.com/photo-1489599849927-2ee91c63baee?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#c8b6ed'},
 {act:'전 · 또 하나의 기적',title:'6월, 찾아온 작은 소식',line:'6월. 우리에게 아주 소중한 소식이 찾아왔습니다. 엄마의 배 속에 찰떡이가 함께하기 시작했습니다.',image:'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#e7b8c7'},
 {act:'전 · 또 하나의 기적',title:'소은이의 빛나는 무대',line:'동시 발표회에서 씩씩하게 자기 이야기를 들려준 소은이. 그 모습이 참 대견했습니다.',image:'https://images.unsplash.com/photo-1503095396549-807759245b35?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#d8b6e8'},
 {act:'전 · 또 하나의 기적',title:'서로의 하루를 견디며',line:'아빠는 새로운 업무로 더 바빠졌고, 엄마는 임신 중에도 회사와 육아를 함께 해냈습니다.',image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#b6c8dc'},
 {act:'결 · 사랑은 계속됩니다',title:'정말 고생 많았어요',line:'완벽하지 않아도 괜찮았던 한 해. 서로를 믿고 하루하루를 살아낸 우리 모두, 정말 수고했어요.',image:'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#edc89d'},
 {act:'결 · 사랑은 계속됩니다',title:'우리 가족의 내일',line:'찰떡이가 태어나면 우리의 우주는 더 커지겠지. 네 사람에서 다섯 사람으로, 사랑도 더 깊어지겠지.',image:'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=2200&auto=format&fit=crop&q=85',duration:8,tint:'#e9c5b7'},
 {act:'결 · 사랑은 계속됩니다',title:'사랑하고, 행복하고, 건강하자',line:'2026년 우리 가족 이야기. 앞으로도 서로의 편이 되어주며 오래오래 사랑하고 행복하고 건강하자.',image:'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=2200&auto=format&fit=crop&q=85',duration:7,tint:'#f5d7a2'}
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
 useEffect(()=>{const onFilmStart=()=>startAudio();window.addEventListener('memory-film-start',onFilmStart);return()=>window.removeEventListener('memory-film-start',onFilmStart);},[startAudio]);
 useEffect(()=>{if(!open)return;setStarted(true);setPaused(false);elapsedRef.current=0;startRef.current=performance.now();startAudio();try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}},[open,startAudio]);
 const begin=()=>{startAudio();try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}setStarted(true);setPaused(false);startRef.current=performance.now()-elapsedRef.current*1000;try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}};
 const togglePause=()=>{if(!started)return;if(paused){startRef.current=performance.now()-elapsedRef.current*1000;setPaused(false);audioRef.current?.master.gain.setTargetAtTime(.13,audioRef.current.ctx.currentTime,1);}else{elapsedRef.current=elapsed;setPaused(true);audioRef.current?.master.gain.setTargetAtTime(.0001,audioRef.current.ctx.currentTime,.3);}};
 const close=()=>{stopAudio();try{wakeRef.current?.release();}catch{}wakeRef.current=null;try{if(document.fullscreenElement)void document.exitFullscreen();}catch{}onClose();};
 useEffect(()=>{if(!open||!started||paused)return;let last=0;const tick=(now:number)=>{if(now-last>80){const t=Math.min(total,(now-startRef.current)/1000);elapsedRef.current=t;setElapsed(t);last=now;if(t>=total){setPaused(true);stopAudio();return;}}rafRef.current=requestAnimationFrame(tick);};rafRef.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(rafRef.current);},[open,started,paused,total,stopAudio]);

 useEffect(()=>{if(!open||!started)return;const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;let alive=true;
 const draw=(now:number)=>{
  if(!alive)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const portrait=window.matchMedia('(orientation: portrait)').matches;
  const w=portrait?window.innerHeight:window.innerWidth,h=portrait?window.innerWidth:window.innerHeight;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const idx=sceneIndex;let t=elapsed;for(let i=0;i<idx;i++)t-=scenes[i].duration;
  const p=Math.max(0,Math.min(1,t/scenes[idx].duration));
  const im=imagesRef.current[idx];
  ctx.fillStyle='#030611';ctx.fillRect(0,0,w,h);
  // Ken Burns: continuous eased zoom and diagonal camera drift on every documentary photograph.
  if(im?.complete&&im.naturalWidth){
   const ease=p*p*(3-2*p),zoom=1.035+.125*ease;
   const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)*zoom;
   const iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;
   const panX=Math.sin(p*Math.PI*.9+idx*.63)*Math.min(w,h)*.075;
   const panY=Math.cos(p*Math.PI*.75+idx*.41)*Math.min(w,h)*.045;
   ctx.drawImage(im,(w-iw)/2-panX,(h-ih)/2-panY,iw,ih);
  }
  // Dark cinematic wash and mandatory soft oval vignette mask around the photograph.
  const wash=ctx.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,'rgba(3,6,17,.28)');wash.addColorStop(.48,'rgba(3,6,17,.12)');wash.addColorStop(1,'rgba(3,6,17,.86)');
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(w/2,h/2);ctx.scale(1,Math.max(.58,Math.min(1,(h/w)*1.15)));
  const radius=Math.max(w,h)*.58;
  const vignette=ctx.createRadialGradient(0,0,Math.min(w,h)*.24,0,0,radius);
  vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(.58,'rgba(0,0,0,.04)');vignette.addColorStop(.82,'rgba(0,0,0,.42)');vignette.addColorStop(1,'rgba(0,0,0,.96)');
  ctx.fillStyle=vignette;ctx.fillRect(-w,-h,w*2,h*2);ctx.restore();

  const star=(x:number,y:number,r:number,alpha:number,color='#fff0c6')=>{
   ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.shadowBlur=r*8;ctx.shadowColor=color;ctx.fillStyle=color;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,r*.22);ctx.beginPath();ctx.moveTo(x-r*2.8,y);ctx.lineTo(x+r*2.8,y);ctx.moveTo(x,y-r*2.8);ctx.lineTo(x,y+r*2.8);ctx.stroke();ctx.restore();
  };
  const orb=(x:number,y:number,r:number,color:string,alpha:number)=>{
   ctx.save();ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x-r*.22,y-r*.28,r*.04,x,y,r);
   g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,color);g.addColorStop(.55,color.replace('1)', '.42)'));g.addColorStop(1,'rgba(70,120,255,0)');
   ctx.fillStyle=g;ctx.shadowBlur=r*.9;ctx.shadowColor=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
  };

  // ACT I — a dark universe; four family stars are born one by one and begin to glow.
  if(idx<=1){
   ctx.fillStyle='rgba(2,5,18,.43)';ctx.fillRect(0,0,w,h);
   const cx=w/2,cy=h*.43,spacing=Math.min(w*.105,75);
   for(let i=0;i<4;i++){
    const born=Math.max(0,Math.min(1,(p*1.65-i*.22)*2.5));
    if(born<=0)continue;
    const pulse=.72+.28*Math.sin(now*.003+i*1.7);
    const x=cx+(i-1.5)*spacing,y=cy+Math.sin(i*1.4)*Math.min(h*.035,18);
    const halo=ctx.createRadialGradient(x,y,1,x,y,32+born*30);
    halo.addColorStop(0,'rgba(255,239,190,'+(.65*born*pulse)+')');halo.addColorStop(1,'rgba(255,211,130,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,35+born*28,0,Math.PI*2);ctx.fill();
    star(x,y,2.2+born*2.2,born*pulse);
   }
   for(let i=0;i<42;i++){const x=(i*173.3+31)%w,y=(i*91.7+Math.sin(now*.0005+i)*8)%h;star(x,y,.55,.15+.2*(.5+.5*Math.sin(now*.001+i)),'#c7dcff');}
  }
  // ACT II — fast orbital star paths and streaming luminous particles, not snowfall.
  if(idx>=2&&idx<=5){
   const cx=w/2,cy=h*.43,base=Math.min(w,h);
   ctx.save();ctx.translate(cx,cy);
   for(let ring=0;ring<4;ring++){
    const rx=base*(.18+ring*.105),ry=base*(.075+ring*.045),rot=now*(.00055+ring*.00016)*(ring%2?-1:1);
    ctx.save();ctx.rotate(rot);ctx.strokeStyle='rgba(137,190,255,.16)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.stroke();
    for(let j=0;j<5;j++){const angle=now*(.0018+ring*.00042)+j*Math.PI*2/5+ring;const x=Math.cos(angle)*rx,y=Math.sin(angle)*ry;star(x,y,1.1+(j%2)*.7,.5+.35*Math.sin(now*.004+j),'#c9eaff');}
    ctx.restore();
   }
   ctx.restore();
   for(let i=0;i<145;i++){
    const speed=.00055+(i%9)*.00009,phase=(now*speed+i*.618)%(Math.PI*2);
    const radius=base*(.12+(i%13)*.031),ecc=.42+(i%5)*.09;
    const x=cx+Math.cos(phase)*radius,y=cy+Math.sin(phase)*radius*ecc;
    const tail=ctx.createLinearGradient(x-Math.cos(phase)*18,y-Math.sin(phase)*9,x,y);
    tail.addColorStop(0,'rgba(115,181,255,0)');tail.addColorStop(1,'rgba(211,239,255,.8)');
    ctx.strokeStyle=tail;ctx.lineWidth=i%4===0?2:1;ctx.beginPath();ctx.moveTo(x-Math.cos(phase)*18,y-Math.sin(phase)*9);ctx.lineTo(x,y);ctx.stroke();
    if(i%3===0)star(x,y,.7,.55,'#d7edff');
   }
  }
  // ACT III — two enormous luminous spheres rotate around one another, collide, flash and merge.
  if(idx>=6&&idx<=8){
   const cx=w/2,cy=h*.43,unit=Math.min(w,h),orbit=unit*(.2*(1-p)+.025);
   const angle=now*.0018+p*Math.PI*2;
   const leftX=cx-Math.cos(angle)*orbit,rightX=cx+Math.cos(angle)*orbit;
   const leftY=cy-Math.sin(angle)*orbit*.55,rightY=cy+Math.sin(angle)*orbit*.55;
   const merge=Math.max(0,Math.min(1,(p-.48)/.3));
   const flash=Math.max(0,1-Math.abs(p-.79)/.12);
   for(let k=0;k<2;k++){
    const x=k===0?leftX:rightX,y=k===0?leftY:rightY;
    ctx.save();ctx.strokeStyle=k===0?'rgba(255,194,160,.55)':'rgba(151,204,255,.58)';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(x,y,unit*.105,unit*.038,angle*(k?1:-1),0,Math.PI*2);ctx.stroke();ctx.restore();
    orb(x,y,unit*(.09*(1-merge)+.105*merge),k===0?'rgba(255,178,139,1)':'rgba(128,190,255,1)',1-merge*.38);
   }
   if(merge>0){orb(cx,cy,unit*(.07+merge*.16),'rgba(255,239,202,1)',merge);}
   if(flash>0){const glow=ctx.createRadialGradient(cx,cy,1,cx,cy,unit*.72);glow.addColorStop(0,'rgba(255,255,255,'+(.95*flash)+')');glow.addColorStop(.16,'rgba(255,231,183,'+(.7*flash)+')');glow.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);}
   for(let i=0;i<110;i++){const a=i*2.399+now*.0007,r=unit*(.04+((i*37)%100)/100*.31)*(1+merge*.6);const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.58;star(x,y,.65,.18+merge*.55,'#fff0d2');}
  }
  // ACT IV — stars rearrange into a Christmas tree; only this act has falling snowflakes.
  if(idx>=9){
   const cx=w/2,top=h*.16,treeH=Math.min(h*.57,w*.48),count=54;
   for(let i=0;i<count;i++){
    const row=i/9|0,col=i%9,rows=6;
    const yy=top+treeH*(row/rows);
    const half=(row+1)*Math.min(w*.012,9);
    const xx=cx+(col-4)*half/4;
    const appear=Math.max(0,Math.min(1,(p*2.2-i/count*.45)*2.2));
    if(appear>0)star(xx,yy,1.1+(i%4)*.35,appear*(.65+.35*Math.sin(now*.003+i)),'#ffe4a6');
   }
   const trunkY=top+treeH*.98;ctx.fillStyle='#d7a86b';ctx.fillRect(cx-3,trunkY,6,treeH*.07);
   star(cx,top-8,5,.9,'#fff3bf');
   // Delicate six-armed snow crystals drift down exclusively over the final tree scene.
   for(let i=0;i<68;i++){
    const fall=(now*.025*(.45+(i%5)*.16)+i*31)%(h+40),x=(i*127.7+Math.sin(now*.0008+i)*24+fall*.13)%w,y=fall-20;
    const r=1.5+(i%4)*.65,alpha=.35+.4*(.5+.5*Math.sin(now*.002+i));
    ctx.save();ctx.translate(x,y);ctx.rotate(now*.0004+i);ctx.strokeStyle='rgba(255,251,239,'+alpha+')';ctx.lineWidth=.8;ctx.beginPath();
    for(let arm=0;arm<6;arm++){ctx.rotate(Math.PI/3);ctx.moveTo(0,0);ctx.lineTo(0,r*2.5);ctx.moveTo(0,r*1.4);ctx.lineTo(-r*.55,r*1.9);ctx.moveTo(0,r*1.4);ctx.lineTo(r*.55,r*1.9);}
    ctx.stroke();ctx.restore();
   }
  }
  rafRef.current=requestAnimationFrame(draw);
 };
 rafRef.current=requestAnimationFrame(draw);
 return()=>{alive=false;cancelAnimationFrame(rafRef.current);};
 },[open,started,sceneIndex,elapsed]);
 useEffect(()=>()=>{stopAudio();try{wakeRef.current?.release();}catch{}},[stopAudio]);
 if(!open)return null;
 return <div className="doc-root" role="dialog" aria-modal="true" aria-label="우리라는 이름으로"><canvas ref={canvasRef} className="doc-canvas"/>{!started?<div className="doc-intro"><div className="doc-stars">✦　✧　✦</div><div className="doc-overline">A FAMILY FILM · 2026</div><h1>우리라는 이름으로</h1><p>종범 · 민주 · 소은 · 찰떡이</p><div className="doc-rule"/><span className="doc-note">서로 다른 별들이 만나, 하나의 우주가 되었습니다.</span><button className="doc-start" onClick={begin}>▶　이야기 시작하기</button><button className="doc-exit" onClick={close}>돌아가기</button><small>이미지 준비 {loaded}/{scenes.length}</small></div>:<><div className="doc-top"><span>2026 · OUR FAMILY STORY</span><button onClick={close} aria-label="닫기">✕</button></div><div className="doc-copy"><div className="doc-act">{scene.act}</div><h2 key={scene.title}>{scene.title}</h2><p key={scene.line}>{scene.line}</p></div><div className="doc-controls"><div className="doc-progress"><i style={{width:(elapsed/total*100)+'%'}}/></div><div className="doc-control-row"><span>{fmt(elapsed)} / {fmt(total)}</span><div><button onClick={()=>{if(elapsed>=total){elapsedRef.current=0;startRef.current=performance.now();setElapsed(0);setPaused(false);startAudio();}else togglePause();}}>{paused?(elapsed>=total?'처음부터 다시 보기':'계속 재생'):'일시정지'}</button><button onClick={close}>끝내기</button></div></div></div>{elapsed>=total&&<div className="doc-end"><div>✦</div><h2>우리라는 이름으로, 영원히.</h2><p>우리의 이야기는 계속됩니다.</p><button onClick={close}>플레이룸으로 돌아가기</button></div>}</>}</div>;
}
