import { useCallback, useEffect, useRef, useState } from 'react';

type Props = { open: boolean; onClose: () => void };
type Scene = { act: string; title: string; line: string; duration: number };

const scenes: Scene[] = [
 {act:'OUR LITTLE UNIVERSE · 01',title:'세 개의 별, 하나의 집',line:'종범, 민주, 소은. 세 사람의 빛에 작은 별 하나가 더해집니다.',duration:7},
 {act:'기 · 우리라는 우주',title:'우리의 작은 세계',line:'익숙한 창가의 불빛, 그 안에 우리의 계절이 쌓였습니다.',duration:7},
 {act:'승 · 함께 쌓아온 날들',title:'손을 잡고 걷는 아침',line:'작은 손을 잡고 걷던 길. 평범한 아침이 오래 남는 추억이 됩니다.',duration:8},
 {act:'승 · 함께 쌓아온 날들',title:'엄마가 안아주는 저녁',line:'하루 끝, 엄마의 품은 소은이에게 가장 따뜻한 집입니다.',duration:8},
 {act:'승 · 함께 쌓아온 날들',title:'소은이의 계절',line:'노래하고 춤추며, 소은이는 자기만의 빛으로 자라났습니다.',duration:7},
 {act:'승 · 함께 쌓아온 날들',title:'평범해서 더 빛나는 순간',line:'함께 둘러앉은 저녁. 이런 순간이 우리를 가족으로 만듭니다.',duration:7},
 {act:'전 · 넷째 별의 약속',title:'우리에게 온 작은 소식',line:'아직 만나지 못한 작은 생명이, 우리의 내일에 빛을 더했습니다.',duration:8},
 {act:'전 · 넷째 별의 약속',title:'기다림도 사랑이 되어',line:'세 사람은 같은 곳을 바라보며, 새로운 만남을 기다립니다.',duration:7},
 {act:'전 · 넷째 별의 약속',title:'서로를 지켜준 한 해',line:'기쁜 날도 걱정스러운 날도, 우리는 서로의 곁에 있었습니다.',duration:8},
 {act:'결 · 더 넓어질 우리의 우주',title:'세 사람에게 건네는 말',line:'종범, 민주, 소은. 올 한 해 참 잘해냈어요.',duration:8},
 {act:'결 · 더 넓어질 우리의 우주',title:'기다리는 네 번째 별',line:'함께 살아가는 사람은 셋. 네 번째 별은 만날 날을 기다립니다.',duration:8},
 {act:'결 · 더 넓어질 우리의 우주',title:'우리의 이야기는 계속됩니다',line:'세 사람의 오늘과 네 번째 별의 내일. 우리의 이야기는 계속됩니다.',duration:7}
];

export default function MemoryDocumentary({open,onClose}:Props){
 const canvasRef=useRef<HTMLCanvasElement|null>(null);
 const rafRef=useRef<number>(0);
 const startRef=useRef(0);
 const elapsedRef=useRef(0);
 const audioRef=useRef<{ctx:AudioContext;master:GainNode;osc:OscillatorNode[];timer:number}|null>(null);
 const wakeRef=useRef<any>(null);
 const [started,setStarted]=useState(false);
 const [paused,setPaused]=useState(false);
 const [elapsed,setElapsed]=useState(0);
 const total=scenes.reduce((n,s)=>n+s.duration,0);
 const sceneIndex=(()=>{let t=elapsed;for(let i=0;i<scenes.length;i++){if(t<scenes[i].duration)return i;t-=scenes[i].duration;}return scenes.length-1;})();
 const scene=scenes[sceneIndex];
 const fmt=(n:number)=>{const v=Math.max(0,Math.floor(n));return Math.floor(v/60)+':'+String(v%60).padStart(2,'0');};

 useEffect(()=>{if(!open)return;setStarted(false);setPaused(false);setElapsed(0);elapsedRef.current=0;},[open]);

 const stopAudio=useCallback(()=>{const a=audioRef.current;if(a){try{window.clearInterval(a.timer);a.master.gain.setTargetAtTime(0,a.ctx.currentTime,.2);window.setTimeout(()=>{void a.ctx.close();},700);}catch{}audioRef.current=null;}},[]);
 const startAudio=useCallback(()=>{if(audioRef.current)return;const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!Ctx)return;const ctx:AudioContext=new Ctx();void ctx.resume();const master=ctx.createGain();master.gain.value=.0001;master.connect(ctx.destination);master.gain.setTargetAtTime(.16,ctx.currentTime,2.4);const osc:OscillatorNode[]=[];const gains=[.2,.12,.1,.075,.035];const chords=[[130.81,164.81,196,261.63,65.41],[110,130.81,164.81,220,55],[87.31,110,130.81,174.61,43.65],[98,123.47,146.83,196,49]];chords[0].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i===4?'triangle':'sine';o.frequency.value=f;o.detune.value=(i-2)*2.5;g.gain.value=gains[i];o.connect(g);g.connect(master);o.start();osc.push(o);});let step=0;const timer=window.setInterval(()=>{step=(step+1)%chords.length;chords[step].forEach((f,i)=>osc[i]?.frequency.setTargetAtTime(f,ctx.currentTime,1.7));},7000);audioRef.current={ctx,master,osc,timer};},[]);
 useEffect(()=>{const onFilmStart=()=>startAudio();window.addEventListener('memory-film-start',onFilmStart);return()=>window.removeEventListener('memory-film-start',onFilmStart);},[startAudio]);
 useEffect(()=>{if(!open)return;setStarted(true);setPaused(false);elapsedRef.current=0;startRef.current=performance.now();startAudio();try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}},[open,startAudio]);
 const begin=()=>{startAudio();try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}setStarted(true);setPaused(false);startRef.current=performance.now()-elapsedRef.current*1000;try{(navigator as any).wakeLock?.request('screen').then((w:any)=>wakeRef.current=w).catch(()=>{});}catch{}};
 const togglePause=()=>{if(!started)return;if(paused){startRef.current=performance.now()-elapsedRef.current*1000;setPaused(false);audioRef.current?.master.gain.setTargetAtTime(.13,audioRef.current.ctx.currentTime,1);}else{elapsedRef.current=elapsed;setPaused(true);audioRef.current?.master.gain.setTargetAtTime(.0001,audioRef.current.ctx.currentTime,.3);}};
 const close=()=>{stopAudio();try{wakeRef.current?.release();}catch{}wakeRef.current=null;try{if(document.fullscreenElement)void document.exitFullscreen();}catch{}onClose();};
 useEffect(()=>{if(!open||!started||paused)return;let last=0;const tick=(now:number)=>{if(now-last>80){const t=Math.min(total,(now-startRef.current)/1000);elapsedRef.current=t;setElapsed(t);last=now;if(t>=total){setPaused(true);stopAudio();return;}}rafRef.current=requestAnimationFrame(tick);};rafRef.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(rafRef.current);},[open,started,paused,total,stopAudio]);

 useEffect(()=>{if(!open||!started)return;const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;let alive=true;
 const stars=Array.from({length:210},(_,i)=>({x:((i*7919)%10007)/10007,y:((i*3571+173)%10009)/10009,z:.12+((i*1877)%997)/997,size:.35+((i*13)%13)/10,phase:(i%23)*.29}));
 const grain=Array.from({length:90},(_,i)=>({x:(i*197)%997/997,y:(i*89)%991/991}));
 const clamp=(v:number)=>Math.max(0,Math.min(1,v));
 const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
 const glow=(x:number,y:number,r:number,inner:string,outer:string)=>{const g=ctx.createRadialGradient(x-r*.16,y-r*.2,Math.max(1,r*.015),x,y,r);g.addColorStop(0,inner);g.addColorStop(.2,outer);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const star=(x:number,y:number,r:number,a:number,tint='#fff0cb')=>{ctx.save();ctx.globalAlpha=clamp(a);glow(x,y,r*5,'rgba(255,255,245,.95)',tint);ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.arc(x,y,Math.max(.7,r*.34),0,Math.PI*2);ctx.fill();ctx.strokeStyle=tint;ctx.lineWidth=Math.max(.5,r*.12);ctx.beginPath();ctx.moveTo(x-r*2.2,y);ctx.lineTo(x+r*2.2,y);ctx.moveTo(x,y-r*2.2);ctx.lineTo(x,y+r*2.2);ctx.stroke();ctx.restore();};
 const sphere=(x:number,y:number,r:number,base:string,halo:string,alpha=1)=>{ctx.save();ctx.globalAlpha=alpha;glow(x,y,r*3.4,halo,'rgba(0,0,0,0)');const g=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.04,x,y,r);g.addColorStop(0,'#fff8e9');g.addColorStop(.18,base);g.addColorStop(.72,halo);g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();};
 const heroStar=(x:number,y:number,r:number,a:number,tint:string,phase:number,clock:number)=>{ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=clamp(a);const pulse=.94+.06*Math.sin(clock*.0011+phase);const halo=ctx.createRadialGradient(x,y,0,x,y,r*7*pulse);halo.addColorStop(0,'rgba(255,250,231,.5)');halo.addColorStop(.12,tint);halo.addColorStop(.38,'rgba(255,214,160,.12)');halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r*7*pulse,0,Math.PI*2);ctx.fill();
 const corona=ctx.createRadialGradient(x-r*.18,y-r*.2,r*.02,x,y,r*1.7);corona.addColorStop(0,'#fffef5');corona.addColorStop(.2,'#fff4d8');corona.addColorStop(.48,tint);corona.addColorStop(.82,'rgba(255,255,255,.16)');corona.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=corona;ctx.beginPath();ctx.arc(x,y,r*1.7,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=tint;ctx.globalAlpha*=.48;ctx.lineWidth=Math.max(.6,r*.035);ctx.beginPath();ctx.ellipse(x,y,r*2.5,r*.66,phase*.07,0,Math.PI*2);ctx.stroke();
 const ray=r*(3.2+.25*Math.sin(clock*.0008+phase));const flare=ctx.createLinearGradient(x-ray,y,x+ray,y);flare.addColorStop(0,'rgba(255,255,255,0)');flare.addColorStop(.48,'rgba(255,248,226,.03)');flare.addColorStop(.5,'rgba(255,255,255,.78)');flare.addColorStop(.52,'rgba(255,248,226,.03)');flare.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=clamp(a)*.7;ctx.strokeStyle=flare;ctx.lineWidth=Math.max(.7,r*.055);ctx.beginPath();ctx.moveTo(x-ray,y);ctx.lineTo(x+ray,y);ctx.stroke();
 ctx.globalAlpha=clamp(a)*.5;ctx.strokeStyle='rgba(255,249,232,.85)';ctx.lineWidth=Math.max(.6,r*.035);ctx.beginPath();ctx.moveTo(x,y-r*2.2);ctx.lineTo(x,y+r*2.2);ctx.stroke();ctx.fillStyle='#fffdf4';ctx.globalAlpha=clamp(a);ctx.beginPath();ctx.arc(x,y,Math.max(1,r*.23),0,Math.PI*2);ctx.fill();ctx.restore();};

 const hill=(y:number,amp:number,color:string,phase:number)=>{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,y);for(let x=0;x<=w+30;x+=30)ctx.lineTo(x,y+Math.sin(x*.004+phase)*amp+Math.sin(x*.011+phase*1.7)*amp*.24);ctx.lineTo(w,h);ctx.closePath();ctx.fill();};
 const windowGlow=(x:number,y:number,ww:number,hh:number)=>{ctx.save();ctx.shadowColor='rgba(255,190,125,.6)';ctx.shadowBlur=ww*.22;const g=ctx.createLinearGradient(x,y,x+ww,y+hh);g.addColorStop(0,'rgba(255,218,166,.92)');g.addColorStop(1,'rgba(184,112,89,.42)');ctx.fillStyle=g;ctx.fillRect(x,y,ww,hh);ctx.fillStyle='rgba(65,45,48,.7)';ctx.fillRect(x+ww*.48,y,ww*.035,hh);ctx.fillRect(x,y+hh*.54,ww,hh*.035);ctx.restore();};
 const person=(x:number,ground:number,height:number,kind:'dad'|'mom'|'child',pose:'walk'|'stand'|'hug'|'dance'='stand',phase=0,scaleX=1)=>{const s=height,child=kind==='child',head=s*(child?.125:.105),shoulder=s*(child?.22:.205),bodyTop=-s*(child?.48:.49),bodyBottom=-s*(child?.17:.13),swing=Math.sin(phase)*s*.055;ctx.save();ctx.translate(x,ground);ctx.scale(scaleX,1);
 // soft contact shadow and rim-lit silhouette
 ctx.fillStyle='rgba(3,7,16,.58)';ctx.beginPath();ctx.ellipse(0,0,s*.2,s*.025,0,0,Math.PI*2);ctx.fill();
 const clothing=ctx.createLinearGradient(-s*.16,-s*.55,s*.18,0);clothing.addColorStop(0,kind==='dad'?'#18283a':kind==='mom'?'#33253a':'#283b50');clothing.addColorStop(.55,kind==='dad'?'#0b1728':kind==='mom'?'#211b2c':'#182a3c');clothing.addColorStop(1,'#070e1b');
 // legs, with a natural stride
 ctx.strokeStyle='#080e1b';ctx.lineCap='round';ctx.lineWidth=s*(child?.064:.075);
 const stride=pose==='walk'?Math.sin(phase)*s*.11:pose==='dance'?Math.sin(phase*1.5)*s*.13:0;
 ctx.beginPath();ctx.moveTo(-s*.055,bodyBottom);ctx.quadraticCurveTo(-s*.075+stride,-s*.08,-s*.09+stride,0);ctx.moveTo(s*.055,bodyBottom);ctx.quadraticCurveTo(s*.075-stride,-s*.08,s*.09-stride,0);ctx.stroke();
 // shoes
 ctx.fillStyle='#070b14';ctx.beginPath();ctx.ellipse(-s*.1+stride,-s*.005,s*.075,s*.022,-.08,0,Math.PI*2);ctx.ellipse(s*.1-stride,-s*.005,s*.075,s*.022,.08,0,Math.PI*2);ctx.fill();
 // torso, shaped rather than stick geometry
 ctx.fillStyle=clothing;ctx.beginPath();ctx.moveTo(-shoulder*.72,bodyTop);ctx.quadraticCurveTo(-s*.19,-s*.42,-s*.15,bodyBottom);ctx.quadraticCurveTo(0,-s*.105,s*.15,bodyBottom);ctx.quadraticCurveTo(s*.19,-s*.42,shoulder*.72,bodyTop);ctx.quadraticCurveTo(0,-s*.55,-shoulder*.72,bodyTop);ctx.closePath();ctx.fill();
 // neck and head
 ctx.fillStyle='#111522';ctx.fillRect(-s*.035,-s*.55,s*.07,s*.09);ctx.fillStyle='#101522';ctx.beginPath();ctx.ellipse(0,-s*(child?.635:.65),head,head*1.08,0,0,Math.PI*2);ctx.fill();
 // hair silhouette: short for dad, longer contour for mom, soft bob for child
 ctx.fillStyle=kind==='dad'?'#080d17':kind==='mom'?'#080b15':'#090d19';ctx.beginPath();ctx.arc(0,-s*(child?.66:.68),head*1.08,Math.PI*1.02,Math.PI*1.98);ctx.quadraticCurveTo(head*.92,-s*.69,head*.82,-s*.61);if(kind==='mom'){ctx.quadraticCurveTo(head*1.28,-s*.48,head*1.03,-s*.39);ctx.lineTo(head*.72,-s*.47);}else if(child){ctx.quadraticCurveTo(head*1.1,-s*.54,head*.85,-s*.48);}ctx.closePath();ctx.fill();
 // arms and hands, pose-specific blocking
 ctx.strokeStyle=clothing;ctx.lineWidth=s*(child?.072:.078);ctx.lineCap='round';ctx.beginPath();
 if(pose==='hug'){ctx.moveTo(-shoulder*.72,bodyTop+.02*s);ctx.quadraticCurveTo(-s*.32,-s*.35,-s*.1,-s*.29);ctx.moveTo(shoulder*.72,bodyTop+.02*s);ctx.quadraticCurveTo(s*.34,-s*.39,s*.08,-s*.31);}
 else if(pose==='dance'){ctx.moveTo(-shoulder*.72,bodyTop);ctx.quadraticCurveTo(-s*.31,-s*.66-swing,-s*.29,-s*.78);ctx.moveTo(shoulder*.72,bodyTop);ctx.quadraticCurveTo(s*.31,-s*.66+swing,s*.29,-s*.8);}
 else {ctx.moveTo(-shoulder*.72,bodyTop);ctx.quadraticCurveTo(-s*.23,-s*.34,-s*.18+swing,-s*.19);ctx.moveTo(shoulder*.72,bodyTop);ctx.quadraticCurveTo(s*.23,-s*.34,s*.18-swing,-s*.19);}
 ctx.stroke();
 // warm edge light separates the figure from the background
 ctx.strokeStyle='rgba(255,207,157,.28)';ctx.lineWidth=Math.max(1,s*.009);ctx.beginPath();ctx.moveTo(-shoulder*.72,bodyTop);ctx.quadraticCurveTo(-s*.22,-s*.48,-s*.15,bodyBottom);ctx.stroke();
 ctx.restore();};
 const tree=(x:number,y:number,size:number,alpha=1)=>{ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#080f1a';ctx.fillRect(x-size*.035,y-size*.34,size*.07,size*.36);for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(x,y-size*(.98-i*.16));ctx.lineTo(x-size*(.28-i*.035),y-size*(.42-i*.09));ctx.lineTo(x+size*(.28-i*.035),y-size*(.42-i*.09));ctx.closePath();ctx.fill();}ctx.restore();};
 const draw=(now:number)=>{if(!alive)return;if(now-lastFrame<28){rafRef.current=requestAnimationFrame(draw);return;}lastFrame=now;const dpr=Math.min(2,window.devicePixelRatio||1),portrait=window.matchMedia('(orientation: portrait)').matches,w=portrait?window.innerHeight:window.innerWidth,h=portrait?window.innerWidth:window.innerHeight;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);
 const time=Math.min(total-.001,elapsedRef.current),cx=w*.5,cy=h*.43,u=Math.min(w,h),fadeIn=ease(time/1.7),fadeOut=ease((total-time)/1.4);
 let index=0,local=time;for(let i=0;i<scenes.length;i++){if(local<scenes[i].duration){index=i;break;}local-=scenes[i].duration;}const p=clamp(local/scenes[index].duration);ctx.save();ctx.translate(cx+Math.sin(p*Math.PI)*u*.006,cy+Math.cos(p*Math.PI)*u*.004);ctx.scale(1+.022*p,1+.022*p);ctx.translate(-cx,-cy);const sceneFade=ease(local/.52);
 // Scene-specific color script: night indigo -> intimate amber -> sunrise gold.
 const palettes=[['#030713','#101b34'],['#090d1a','#422d36'],['#17283a','#e5a77d'],['#171322','#68424b'],['#152235','#b66f61'],['#101a2a','#7e5c53'],['#101a2a','#704b56'],['#101a2a','#57465a'],['#111b2c','#b17b69'],['#0d1728','#b98268'],['#071020','#263b62'],['#111d30','#e6ad7c']];
 const pal=palettes[index],bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,pal[0]);bg.addColorStop(.62,pal[1]);bg.addColorStop(1,'#050812');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // Atmospheric depth, distant haze and subtle volumetric light
 for(let i=0;i<5;i++){const x=w*(.12+i*.19)+Math.sin(now*.00009+i*1.7)*u*.08,y=h*(.22+(i%3)*.16);const g=ctx.createRadialGradient(x,y,0,x,y,u*(.27+i*.035));g.addColorStop(0,index===0||index===10?'rgba(115,150,220,.09)':'rgba(255,190,135,.075)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 // Background stars are restrained once the story moves into the home.
 for(let i=0;i<stars.length;i++){const s=stars[i],visibility=index===0||index===10||index===11?1:index===6||index===7?.32:.12;star(s.x*w,s.y*h,s.size*(.5+s.z),visibility*(.12+.5*(.5+.5*Math.sin(now*.001+s.phase)))*fadeOut,'#dce9ff');}
 if(index===0){
  // Opening composition: deep-space layers, a restrained nebula, three close family lights and one distant waiting light.
  const nebula=(x:number,y:number,r:number,color:string,alpha:number)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color.replace('ALPHA',String(alpha)));g.addColorStop(.42,color.replace('ALPHA',String(alpha*.34)));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);};
  nebula(cx-u*.12,cy-u*.02,u*.55,'rgba(125,112,176,ALPHA)',.12);nebula(cx+u*.24,cy-u*.16,u*.38,'rgba(78,124,176,ALPHA)',.13);nebula(cx-u*.38,cy+u*.12,u*.28,'rgba(190,139,113,ALPHA)',.07);
  // Dust lanes are broad and soft, not a field of equally bright dots.
  ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(cx,cy);ctx.rotate(-.19);const dust=ctx.createLinearGradient(-u*.58,0,u*.58,0);dust.addColorStop(0,'rgba(0,0,0,0)');dust.addColorStop(.25,'rgba(173,157,197,.018)');dust.addColorStop(.52,'rgba(205,177,151,.075)');dust.addColorStop(.78,'rgba(117,147,192,.025)');dust.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=dust;ctx.fillRect(-u*.58,-u*.13,u*1.16,u*.26);ctx.restore();
  const family=[{x:cx-u*.25,y:cy+u*.015,r:u*.023,phase:.2},{x:cx-u*.075,y:cy-u*.095,r:u*.031,phase:1.4},{x:cx+u*.105,y:cy+u*.015,r:u*.021,phase:2.7}];
  // A curved, low-contrast light path visually groups the three existing family members.
  ctx.save();ctx.globalAlpha=.23;ctx.strokeStyle='rgba(255,218,170,.58)';ctx.lineWidth=Math.max(1,u*.0012);ctx.beginPath();ctx.moveTo(family[0].x,family[0].y);ctx.quadraticCurveTo(cx-u*.075,cy-u*.23,family[2].x,family[2].y);ctx.stroke();ctx.restore();
  family.forEach((s,i)=>{const a=ease((p-i*.11)/.42);heroStar(s.x+Math.sin(now*.00013+s.phase)*u*.002,s.y,s.r,a,'rgba(255,195,128,.78)',s.phase,now);});
  // The fourth point stays visually separate and arrives later; it is a promise, not a fourth person.
  const arrival=ease((p-.38)/.48);const bx=cx+u*.31,by=cy-u*.2;
  heroStar(bx,by,u*.014,arrival,'rgba(155,193,255,.82)',4.2,now);
  // Tiny distant stars establish scale; brightness is deliberately restrained.
  const horizon=h*.79;hill(horizon,u*.025,'#080e1b',now*.00006);hill(horizon+u*.035,u*.018,'#050914',now*.00008);
  const lowerHaze=ctx.createLinearGradient(0,h*.55,0,h);lowerHaze.addColorStop(0,'rgba(5,9,20,0)');lowerHaze.addColorStop(1,'rgba(5,9,20,.38)');ctx.fillStyle=lowerHaze;ctx.fillRect(0,h*.55,w,h*.45);
 }else if(index===1){
  // A home at blue hour; the window is the warm center of the family universe.
  hill(h*.83,u*.025,'#101727',now*.0001);ctx.fillStyle='#080d18';ctx.fillRect(w*.14,h*.32,w*.72,h*.55);ctx.fillStyle='#171e2c';ctx.fillRect(w*.18,h*.35,w*.64,h*.5);windowGlow(w*.28,h*.39,w*.44,h*.36);ctx.fillStyle='#0b1220';ctx.fillRect(w*.18,h*.73,w*.64,h*.12);
  person(cx-u*.11,h*.86,u*.29,'dad','stand',now*.0005);person(cx,h*.86,u*.22,'child','stand',now*.0007);person(cx+u*.11,h*.86,u*.27,'mom','stand',now*.0006);
 }else if(index===2){
  // Morning walk: deep path perspective, foreground grasses and three distinct figures.
  const horizon=h*.63;const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#24394e');sky.addColorStop(1,'#e7a77e');ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon);glow(w*.73,h*.29,u*.22,'rgba(255,239,201,.75)','rgba(255,177,115,.3)');
  hill(horizon,u*.055,'#344454',now*.00012);hill(horizon+u*.07,u*.045,'#172738',now*.00015);
  ctx.fillStyle='#111a27';ctx.beginPath();ctx.moveTo(cx-u*.09,horizon);ctx.lineTo(cx+u*.09,horizon);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
  for(let i=0;i<24;i++){const side=i%2?1:-1,x=cx+side*(u*.13+(i%6)*u*.09),y=horizon+(i%7)*u*.038;tree(x,y,u*(.12+(i%4)*.025),.65);}
  person(cx-u*.12+Math.sin(now*.001)*u*.012,h*.91,u*.32,'dad','walk',now*.004);person(cx+u*.025,h*.91,u*.19,'child','walk',now*.005);person(cx+u*.16,h*.91,u*.3,'mom','walk',now*.004+1);
 }else if(index===3){
  // Mother and daughter embrace: medium-wide composition, warm window and soft foreground.
  ctx.fillStyle='#11121d';ctx.fillRect(w*.08,h*.15,w*.84,h*.85);windowGlow(w*.62,h*.22,w*.22,h*.35);ctx.fillStyle='#29202a';ctx.fillRect(0,h*.78,w,h*.22);
  glow(cx,h*.58,u*.42,'rgba(255,207,159,.14)','rgba(255,165,125,.12)');
  person(cx-u*.055,h*.91,u*.33,'mom','hug',now*.001);person(cx+u*.07,h*.91,u*.23,'child','hug',now*.0015);
  // Foreground curtain frames the embrace.
  const curtain=ctx.createLinearGradient(0,0,w*.18,0);curtain.addColorStop(0,'rgba(5,8,16,.95)');curtain.addColorStop(1,'rgba(5,8,16,0)');ctx.fillStyle=curtain;ctx.fillRect(0,0,w*.18,h);
 }else if(index===4){
  // Soyeun dancing: a child-sized pool of light, room details held in soft focus.
  ctx.fillStyle='#182131';ctx.fillRect(0,h*.65,w,h*.35);windowGlow(w*.12,h*.2,w*.2,h*.34);glow(cx,h*.61,u*.48,'rgba(255,225,177,.2)','rgba(240,153,123,.12)');
  ctx.fillStyle='rgba(255,222,173,.12)';ctx.beginPath();ctx.ellipse(cx,h*.88,u*.26,u*.045,0,0,Math.PI*2);ctx.fill();
  person(cx,h*.9,u*.31,'child','dance',now*.004);
  for(let i=0;i<8;i++){const a=now*.0007+i*Math.PI/4;star(cx+Math.cos(a)*u*.22,h*.56+Math.sin(a)*u*.12,u*.004,.45,'#ffe6bb');}
 }else if(index===5){
  // Everyday family moment around a table, with layered room and practical lights.
  ctx.fillStyle='#171d2a';ctx.fillRect(0,h*.68,w,h*.32);windowGlow(w*.12,h*.16,w*.19,h*.27);windowGlow(w*.7,h*.2,w*.16,h*.23);
  ctx.fillStyle='#33272a';ctx.beginPath();ctx.ellipse(cx,h*.78,u*.32,u*.065,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#100f18';ctx.fillRect(cx-u*.29,h*.78,u*.58,h*.17);
  person(cx-u*.17,h*.77,u*.25,'dad','stand',now*.0007);person(cx,h*.74,u*.2,'child','stand',now*.0008);person(cx+u*.17,h*.77,u*.24,'mom','stand',now*.0007);
  glow(cx,h*.54,u*.17,'rgba(255,216,158,.24)','rgba(255,174,120,.08)');
 }else if(index===6){
  // The news arrives quietly: a close, intimate maternal silhouette by a lit window.
  ctx.fillStyle='#0b1422';ctx.fillRect(0,0,w,h);windowGlow(w*.62,h*.12,w*.24,h*.55);const light=ctx.createLinearGradient(w*.62,h*.2,w*.34,h*.85);light.addColorStop(0,'rgba(255,207,154,.2)');light.addColorStop(1,'rgba(255,207,154,0)');ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(w*.62,h*.2);ctx.lineTo(w*.86,h*.2);ctx.lineTo(w*.58,h*.9);ctx.lineTo(w*.28,h*.9);ctx.closePath();ctx.fill();
  person(cx-u*.08,h*.91,u*.38,'mom','stand',now*.0006);glow(cx-u*.08,h*.69,u*.1,'rgba(255,211,164,.18)','rgba(255,173,120,.1)');
  // The fourth star is reflected softly in the window, never represented as a fourth person.
  sphere(w*.75,h*.3,u*.025,'#dceaff','rgba(117,169,255,.75)',.8);
 }else if(index===7){
  // Waiting: three family members looking toward the same distant light.
  const horizon=h*.68;hill(horizon,u*.05,'#243047',now*.0001);hill(horizon+u*.07,u*.045,'#111a2b',now*.00012);glow(cx,h*.35,u*.36,'rgba(255,231,192,.2)','rgba(128,162,215,.12)');
  person(cx-u*.15,h*.91,u*.3,'dad','stand',now*.0004);person(cx,h*.91,u*.19,'child','stand',now*.0005);person(cx+u*.15,h*.91,u*.29,'mom','stand',now*.0004);
  sphere(cx+u*.25,h*.26,u*.018,'#dceaff','rgba(121,172,255,.8)',.9);
 }else if(index===8){
  // Together through the year: a layered dusk landscape and a close family grouping.
  const horizon=h*.61;const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#26384b');sky.addColorStop(.6,'#b77b6d');sky.addColorStop(1,'#172033');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);glow(w*.7,h*.34,u*.25,'rgba(255,228,186,.7)','rgba(255,159,115,.18)');hill(horizon,u*.05,'#4a4651',now*.0001);hill(horizon+u*.08,u*.04,'#1b2637',now*.00014);
  person(cx-u*.12,h*.91,u*.3,'dad','stand',now*.0005);person(cx,h*.91,u*.2,'child','stand',now*.0007);person(cx+u*.12,h*.91,u*.29,'mom','stand',now*.0005);
 }else if(index===9){
  // A wide rear-view family shot: three silhouettes, not four, moving toward the light.
  const horizon=h*.57;const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#0c1930');sky.addColorStop(1,'#d29a7b');ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon);glow(cx,horizon,u*.3,'rgba(255,228,190,.72)','rgba(240,158,119,.18)');hill(horizon,u*.04,'#3b3d4a',now*.0001);hill(horizon+u*.08,u*.045,'#151d2c',now*.00014);
  person(cx-u*.13,h*.92,u*.34,'dad','walk',now*.002);person(cx,h*.92,u*.22,'child','walk',now*.0025);person(cx+u*.13,h*.92,u*.32,'mom','walk',now*.002);
 }else if(index===10){
  // Three steady stars form the family constellation; the fourth remains a little apart.
  const pts=[[-.19,-.12],[-.06,-.25],[.08,-.12]],fourth=[.27,-.31];ctx.save();ctx.translate(cx,cy);ctx.strokeStyle='rgba(233,207,163,.42)';ctx.lineWidth=1.2;ctx.beginPath();pts.forEach((v,i)=>{if(i===0)ctx.moveTo(v[0]*u,v[1]*u);else ctx.lineTo(v[0]*u,v[1]*u);});ctx.stroke();ctx.restore();
  pts.forEach((v,i)=>sphere(cx+v[0]*u,cy+v[1]*u,u*(.025-i*.003),'#ffe8bf','rgba(255,184,125,.8)',.95));
  const arrival=ease((p-.2)/.55);sphere(cx+fourth[0]*u,cy+fourth[1]*u,u*.018,'#dceaff','rgba(121,173,255,.8)',arrival);star(cx+fourth[0]*u,cy+fourth[1]*u,u*.004,arrival,'#e4efff');
 }else{
  // Dawn over the family home; three figures in foreground and a fourth star fading into morning.
  const horizon=h*.64;const dawn=ctx.createLinearGradient(0,0,0,h);dawn.addColorStop(0,'#17243b');dawn.addColorStop(.58,'#d69b7b');dawn.addColorStop(1,'#f0c59a');ctx.fillStyle=dawn;ctx.fillRect(0,0,w,h);glow(cx,horizon-u*.06,u*.4,'rgba(255,235,202,.65)','rgba(255,173,125,.16)');hill(horizon,u*.045,'#4c4650',now*.0001);hill(horizon+u*.08,u*.04,'#182536',now*.00014);
  tree(w*.13,h*.89,u*.35,.9);tree(w*.87,h*.89,u*.35,.9);
  person(cx-u*.13,h*.92,u*.31,'dad','stand',now*.0005);person(cx,h*.92,u*.21,'child','stand',now*.0006);person(cx+u*.13,h*.92,u*.3,'mom','stand',now*.0005);
  const fourth=ease(1-p*.8);star(cx+u*.28,h*.18,u*.009,fourth,'#dceaff');
 }
 // A restrained lower-frame light falloff keeps the image legible without boxing in the scene.
 const lower=ctx.createLinearGradient(0,h*.52,0,h);lower.addColorStop(0,'rgba(2,5,12,0)');lower.addColorStop(.55,'rgba(2,5,12,.12)');lower.addColorStop(1,'rgba(2,5,12,.48)');ctx.fillStyle=lower;ctx.fillRect(0,h*.52,w,h*.48);
 // Foreground framing and cinematic lens falloff.
 const edge=ctx.createLinearGradient(0,0,w,0);edge.addColorStop(0,'rgba(3,6,13,.45)');edge.addColorStop(.18,'rgba(3,6,13,0)');edge.addColorStop(.82,'rgba(3,6,13,0)');edge.addColorStop(1,'rgba(3,6,13,.45)');ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
 const vignette=ctx.createRadialGradient(cx,cy,u*.18,cx,cy,u*.82);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(.68,'rgba(0,0,0,.12)');vignette.addColorStop(1,'rgba(0,0,0,.68)');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 // Fixed, deterministic film grain avoids random flicker between frames.
 ctx.fillStyle='rgba(255,255,255,.025)';for(const g of grain){const x=(g.x*w+now*.002)%w,y=(g.y*h+now*.001)%h;ctx.fillRect(x,y,1,1);}
 // Restrained widescreen matte.
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(0,0,w,h*.035);ctx.fillRect(0,h*.965,w,h*.035);
 ctx.restore();if(sceneFade<1){ctx.fillStyle='rgba(0,0,0,'+(1-sceneFade)+')';ctx.fillRect(0,0,w,h);}if(time<1.5){ctx.fillStyle='rgba(0,0,0,'+(1-fadeIn)+')';ctx.fillRect(0,0,w,h);}if(time>total-1.5){ctx.fillStyle='rgba(0,0,0,'+(1-fadeOut)+')';ctx.fillRect(0,0,w,h);}
 rafRef.current=requestAnimationFrame(draw);};
 let lastFrame=0;rafRef.current=requestAnimationFrame(draw);return()=>{alive=false;cancelAnimationFrame(rafRef.current);};
 },[open,started,total]);
 useEffect(()=>()=>{stopAudio();try{wakeRef.current?.release();}catch{}},[stopAudio]);
 if(!open)return null;
 return <div className="doc-root" role="dialog" aria-modal="true" aria-label="우리라는 이름으로"><canvas ref={canvasRef} className="doc-canvas"/>{!started?<div className="doc-intro"><div className="doc-stars">✦　✧　✦　✧</div><div className="doc-overline">A FAMILY STORY · 2026</div><h1>우리라는 이름으로</h1><p>종범 · 민주 · 소은</p><div className="doc-rule"/><span className="doc-note">세 사람의 오늘, 그리고 태어날 아기를 기다리는 네 번째 별.</span><button className="doc-start" onClick={begin}>▶　이야기 시작하기</button><button className="doc-exit" onClick={close}>돌아가기</button><small>90초 시네마틱 애니메이션</small></div>:<><div className="doc-top"><span>2026 · OUR FAMILY STORY</span><button onClick={close} aria-label="닫기">✕</button></div><div className={`doc-copy doc-copy-minimal ${sceneIndex===0?'doc-opening-caption':''}`} style={{position:'absolute',left:'10%',right:'10%',top:'auto',bottom:'17%',pointerEvents:'none',textShadow:'0 2px 18px rgba(0,0,0,.9)'}}><div className="doc-act" style={{letterSpacing:'.22em',fontSize:'clamp(10px,1.3vw,13px)',color:'#e8c99b',marginBottom:'14px'}}>{scene.act}</div><h2 key={scene.title} style={{fontFamily:'Georgia,serif',fontWeight:500,fontSize:'clamp(27px,4.2vw,50px)',lineHeight:1.2,color:'#fff7e9',margin:'0 0 14px',animation:'docFadeIn 1.2s ease both'}}>{scene.title}</h2><p key={scene.line} style={{fontSize:'clamp(13px,1.55vw,17px)',lineHeight:1.8,color:'rgba(255,245,230,.88)',maxWidth:'760px',margin:'0',animation:'docFadeIn 1.8s ease both'}}>{scene.line}</p></div><div className="doc-controls"><div className="doc-progress"><i style={{width:(elapsed/total*100)+'%'}}/></div><div className="doc-control-row"><span>{fmt(elapsed)} / {fmt(total)}</span><div><button onClick={()=>{if(elapsed>=total){elapsedRef.current=0;startRef.current=performance.now();setElapsed(0);setPaused(false);startAudio();}else togglePause();}}>{paused?(elapsed>=total?'처음부터 다시 보기':'계속 재생'):'일시정지'}</button><button onClick={close}>끝내기</button></div></div></div>{elapsed>=total&&<div className="doc-end"><div>✦</div><h2>세 사람의 오늘, 네 번째 별의 내일.</h2><p>우리의 우주는 조금 더 넓어집니다.</p><button onClick={close}>플레이룸으로 돌아가기</button></div>}</>}</div>;
}
