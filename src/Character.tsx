import {useEffect,useRef,useState} from 'react';
import './character.css';
const ROOT='/characters/jongbeom/';
export const FACES=['neutral','smile','laugh','wink','surprise','shock','thinking','shy','angry','sulky','sad','cry','eating','amazed','cheer','sleep'] as const;
export const COSTUMES=['basic','suit','sport','detective','diver','pajamas','chef','magician','dance','hero'];
export const PROPS=['','ball','balloon','book','card','clipboard','clock','fish','flag','flashlight','gift','glasses','hat','headphones','heart','mallet','magnifier','mask','microphone','number','phone','puzzle','riceCake','star','stone','target','trophy','umbrella','watermelon','whistle','xylophone'];
export const MOTIONS=["idle","breathe","blink","walk","run","jump","land","sit","stand","turn","crawl","roll","kick","spin","fall","slide","balance","squat","stretch","hop","sneak","dodge","throw","catch","eat","chew","play","hold","point","lift","hide","tap","laugh","cry","clap","shock","cheer","angry","shy","sad","nod","shake","cancan","wave","step","twist","shuffle","bounce","moonwalk","disco","swing","bow","enter","exit","teleport","zoom","salute","greet","reveal","celebrate"];
export const EFFECTS=['','anger','confetti','dust','firework','glow','heart','impact','note','question','ring','shock','sleep','smoke','spark','speed','splash','star','sweat','tear','wind'];
type Pose={x:number;y:number;r:number;a:number;b:number;l:number;k:number;s:number};
const rest:Pose={x:0,y:0,r:0,a:12,b:-12,l:0,k:0,s:1};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function poseAt(motion:string,p:number):Pose{
 const t=clamp(p), w=Math.sin(t*Math.PI*2), h=Math.sin(t*Math.PI), q=Math.sin(t*Math.PI*4);
 const v={...rest};
 switch(motion){
 case 'idle':case 'breathe':case 'blink':v.y=-1.5*h;v.s=1+.015*h;break;
 case 'walk':case 'run':case 'moonwalk':case 'sneak':v.a=35*w;v.b=-35*w;v.l=-35*w;v.k=35*w;v.y=-3*Math.abs(w);v.r=motion==='run'?10:motion==='sneak'?18:0;break;
 case 'jump':case 'hop':case 'bounce':v.y=-24*h;v.a=-75*h;v.b=75*h;v.l=25*h;v.k=-25*h;break;
 case 'land':case 'squat':case 'sit':v.y=13*h;v.s=1-.16*h;v.l=45*h;v.k=-45*h;break;
 case 'stand':v.y=8*(1-t);v.s=.9+.1*t;break;
 case 'turn':case 'spin':v.r=360*t;break;
 case 'roll':v.r=360*t;v.y=-5*h;v.l=35*h;v.k=-35*h;break;
 case 'crawl':v.r=70*h;v.y=12*h;v.a=55*q;v.b=-55*q;v.l=40*q;v.k=-40*q;break;
 case 'kick':case 'cancan':v.l=-90*h;v.k=motion==='cancan'?80*Math.max(0,-w):0;v.a=55*h;v.b=-55*h;break;
 case 'fall':v.r=90*h;v.y=12*h;break;
 case 'slide':case 'dodge':v.x=13*w;v.r=18*w;v.y=5*h;break;
 case 'balance':v.r=12*w;v.a=80;v.b=-80;v.l=12*w;break;
 case 'stretch':case 'lift':case 'salute':v.a=motion==='salute'?145:160*h;v.b=motion==='salute'?-12:-160*h;break;
 case 'throw':v.a=160*h;v.r=-12*h;break;
 case 'catch':v.a=110*h;v.b=-110*h;v.y=6*h;break;
 case 'eat':case 'chew':v.a=95;v.y=-2*Math.abs(q);v.s=1+.025*q;break;
 case 'play':case 'tap':v.a=65+20*q;v.b=-65-20*q;break;
 case 'hold':v.a=55;v.b=-55;break;
 case 'point':v.a=95;break;
 case 'hide':v.y=18*h;v.s=1-.35*h;break;
 case 'laugh':case 'cry':v.y=3*q;v.r=5*w;break;
 case 'clap':v.a=70+25*q;v.b=-70-25*q;break;
 case 'shock':v.y=-10*h;v.a=100*h;v.b=-100*h;break;
 case 'cheer':case 'celebrate':v.y=-18*Math.abs(w);v.a=150;v.b=-150;break;
 case 'angry':v.r=4*q;v.a=35;v.b=-35;break;
 case 'shy':case 'sad':v.r=-7*h;v.y=5*h;break;
 case 'nod':v.s=1-.07*Math.abs(w);break;
 case 'shake':v.x=5*q;break;
 case 'wave':case 'greet':v.a=135+25*q;break;
 case 'step':case 'shuffle':v.x=8*w;v.l=35*w;v.k=-35*w;break;
 case 'twist':case 'disco':case 'swing':v.r=15*w;v.a=85+45*w;v.b=-85+45*w;v.l=25*w;v.k=-25*w;break;
 case 'bow':v.r=24*h;v.y=5*h;break;
 case 'enter':v.x=-30*(1-t);v.s=.7+.3*t;break;
 case 'exit':v.x=30*t;v.s=1-.3*t;break;
 case 'teleport':v.s=.2+.8*Math.abs(2*t-1);break;
 case 'zoom':v.s=1+.2*h;break;
 case 'reveal':v.s=.8+.2*t;v.a=100*h;v.b=-100*h;break;
 }
 return v;
}
const durations:Record<string,number>={idle:1800,breathe:2200,blink:1600,walk:850,run:550,jump:1000,roll:1400,crawl:1500,chew:550,wave:1200,cheer:1000,cancan:850};
export function Character({face='neutral',costume='basic',motion='idle',prop='',effect='',hand='relaxed',speed=1,direction=1,progress,small=false}:{face?:string;costume?:string;motion?:string;prop?:string;effect?:string;hand?:string;speed?:number;direction?:number;progress?:number;small?:boolean}){
 const root=useRef<SVGGElement>(null);
 const armA=useRef<SVGGElement>(null),armB=useRef<SVGGElement>(null),legA=useRef<SVGGElement>(null),legB=useRef<SVGGElement>(null);
 useEffect(()=>{
  let id=0;const start=performance.now();const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const render=(t:number)=>{const p=poseAt(motion,reduced?0:progress??((t-start)*speed/(durations[motion]||1200))%1);
   root.current?.setAttribute('transform','translate('+p.x+' '+p.y+') translate(60 105) rotate('+p.r+') scale('+direction*p.s+' '+p.s+') translate(-60 -105)');
   armA.current?.setAttribute('transform','rotate('+p.a+' 42 100)');armB.current?.setAttribute('transform','rotate('+p.b+' 78 100)');
   legA.current?.setAttribute('transform','rotate('+p.l+' 50 123)');legB.current?.setAttribute('transform','rotate('+p.k+' 70 123)');
   if(progress===undefined&&!reduced)id=requestAnimationFrame(render);
  };render(start);return()=>cancelAnimationFrame(id);
 },[motion,speed,direction,progress]);
 const img=(folder:string,name:string,x:number,y:number,w:number,h:number)=> <image href={ROOT+folder+'/'+name} x={x} y={y} width={w} height={h}/>;
 return <svg className={'jb-character'+(small?' jb-small':'')} viewBox="0 0 120 160" aria-hidden="true" focusable="false">
  <ellipse cx="60" cy="149" rx="26" ry="4" fill="#000" opacity=".15"/>
  <g ref={root}>
   <g ref={legA}>{img('body','thigh.svg',33,108,34,36)}{img('body','shin.svg',33,122,34,35)}{img('body','shoe.svg',31,135,37,24)}</g>
   <g ref={legB}>{img('body','thigh.svg',53,108,34,36)}{img('body','shin.svg',53,122,34,35)}{img('body','shoe.svg',51,135,37,24)}</g>
   <g ref={armA}>{img('body','upper-arm.svg',25,89,34,37)}{img('body','forearm.svg',25,105,34,35)}{img('hands',hand+'.svg',29,120,26,26)}{prop&&img('props',prop+'.svg',12,112,37,37)}</g>
   <g ref={armB}>{img('body','upper-arm.svg',61,89,34,37)}{img('body','forearm.svg',61,105,34,35)}{img('hands',hand+'.svg',65,120,26,26)}</g>
   {img('costumes',costume+'.svg',22,78,76,72)}
   {img('faces',(FACES.includes(face as typeof FACES[number])?face:'neutral')+'.webp',4,0,112,110)}
   {effect&&img('effects',effect+'.svg',82,2,36,36)}
  </g>
 </svg>;
}
const scenes:Record<string,[string,string,string,string]>={
 'rice-thief':['smile','basic','riceCake','eat'],'spot-difference':['thinking','detective','magnifier','point'],'missing-card':['thinking','basic','card','hold'],'night-visitor':['neutral','detective','flashlight','sneak'],'balloon-pop':['smile','basic','balloon','hold'],'count-fish':['amazed','diver','fish','wave'],'ringtone':['neutral','basic','phone','hold'],'number-combo':['thinking','basic','number','point'],'clock':['neutral','basic','clock','point'],'watermelon-seeds':['eating','chef','watermelon','chew'],'target':['neutral','sport','ball','throw'],'xylophone':['smile','basic','mallet','play'],'fart-count':['shy','basic','','shy'],'can-can':['smile','dance','','cancan'],'sprint':['neutral','sport','','run'],'stepping-stones':['neutral','sport','stone','balance'],'dance-dance':['smile','dance','','disco'],'shapes':['thinking','basic','card','point'],'picture-puzzle':['thinking','basic','puzzle','hold'],'who-is-it':['thinking','detective','mask','hold']};
export function GameMascot({id,small=false}:{id:string;small?:boolean}){const [face,costume,prop,motion]=scenes[id]||['smile','basic','','idle'];return <Character face={face} costume={costume} prop={prop} motion={small?'idle':motion} small={small}/>;}
export function Mascot({face='smile',motion='idle',prop='',costume='basic'}:{face?:string;motion?:string;prop?:string;costume?:string}){return <span className="jb-inline"><Character face={face} motion={motion} prop={prop} costume={costume} small/></span>;}
export function CharacterLab({close}:{close:()=>void}){
 const [face,setFace]=useState<string>('smile'),[motion,setMotion]=useState('wave'),[costume,setCostume]=useState('basic'),[prop,setProp]=useState(''),[effect,setEffect]=useState(''),[hand,setHand]=useState('relaxed'),[speed,setSpeed]=useState(1),[direction,setDirection]=useState(1);
 const select=(label:string,value:string,values:readonly string[],change:(v:string)=>void)=><label>{label}<select value={value} onChange={e=>change(e.target.value)}>{values.map(v=><option key={v} value={v}>{v||'없음'}</option>)}</select></label>;
 return <div className="jb-lab-backdrop"><section className="jb-lab" role="dialog" aria-modal="true" aria-label="캐릭터 테스트룸"><header><h2>캐릭터 테스트룸</h2><button className="secondary" onClick={close}>닫기</button></header><div className="jb-lab-content"><div className="jb-lab-preview"><Character face={face} motion={motion} costume={costume} prop={prop} effect={effect} hand={hand} speed={speed} direction={direction}/></div><div className="jb-lab-controls">{select('표정',face,FACES,setFace)}{select('동작',motion,MOTIONS,setMotion)}{select('의상',costume,COSTUMES,setCostume)}{select('소품',prop,PROPS,setProp)}{select('효과',effect,EFFECTS,setEffect)}{select('손',hand,['relaxed','clap','fist','grip','hold','open','peace','pinch','point','stop','thumb','wave'],setHand)}<label>속도 {speed.toFixed(1)}배<input type="range" min=".5" max="2" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label><button className="secondary" onClick={()=>setDirection(d=>-d)}>좌우 반전</button></div></div></section></div>;
}
