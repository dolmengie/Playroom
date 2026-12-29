import {useEffect,useId,useRef,useState} from 'react';
import './character.css';
import {holidayProfile,type HolidayProfile} from './holidayDesign';
import {orbitCue} from './IntroChoreography';
import {filmPoseAt,armJointsAt,hostFaceAt,arrivalLegsAt,ARRIVAL_END,fabricPath,filmHandPath,filmHandOpenAt,effortActingAt,filmSleeveAt,summonActingAt,breathVisualAt} from './HeroBlocking';
const ROOT='/characters/jongbeom/';
const filmFaceImages=new Map<string,HTMLImageElement>();
const decodedFilmFaces=new Set<string>();
export function primeFilmFaces(){
 if(typeof Image==='undefined')return;
 for(const name of ['neutral','smile','thinking','sulky','surprise','laugh']){
  if(filmFaceImages.has(name))continue;
  const img=new Image();filmFaceImages.set(name,img);
  img.addEventListener('load',()=>{if(filmFaceImages.get(name)===img&&img.naturalWidth>0)decodedFilmFaces.add(name);},{once:true});
  img.addEventListener('error',()=>{decodedFilmFaces.delete(name);if(filmFaceImages.get(name)===img)filmFaceImages.delete(name);},{once:true});
  img.src=ROOT+'faces/'+name+'.webp';
  if(typeof img.decode==='function')void img.decode().then(()=>{if(filmFaceImages.get(name)===img)decodedFilmFaces.add(name);}).catch(()=>{if(img.complete&&img.naturalWidth>0&&filmFaceImages.get(name)===img)decodedFilmFaces.add(name);});
 }
}
export const FACES=['neutral','smile','laugh','wink','surprise','shock','thinking','shy','angry','sulky','sad','cry','eating','amazed','cheer','sleep'] as const;
export const COSTUMES=['basic','suit','tuxedo','sport','detective','diver','pajamas','chef','magician','dance','hero'];
export const PROPS=['','ball','balloon','book','card','clipboard','clock','fish','flag','flashlight','gift','glasses','hat','headphones','heart','mallet','magnifier','mask','microphone','number','phone','puzzle','riceCake','star','stone','target','trophy','umbrella','watermelon','whistle','xylophone'];
export const MOTIONS=["idle","breathe","blink","walk","run","jump","land","sit","stand","turn","crawl","roll","kick","spin","fall","slide","balance","squat","stretch","hop","sneak","dodge","throw","catch","eat","chew","play","hold","point","lift","hide","tap","laugh","cry","clap","shock","cheer","angry","shy","sad","nod","shake","cancan","wave","step","twist","shuffle","bounce","moonwalk","disco","swing","bow","enter","exit","teleport","zoom","salute","greet","reveal","celebrate"];
export const EFFECTS=['','anger','confetti','dust','firework','glow','heart','impact','note','question','ring','shock','sleep','smoke','spark','speed','splash','star','sweat','tear','wind'];
type Pose={x:number;y:number;r:number;head:number;lean:number;sx:number;sy:number;shoulderL:number;shoulderR:number;elbowL:number;elbowR:number;hipL:number;hipR:number;kneeL:number;kneeR:number};
// Two-bone leg IK: solve the knee and hip from the ankle target, then compensate ankle rotation.
export function legIK(dx:number,dy:number,bend:number){const upper=20,lower=17;const distance=Math.max(4,Math.min(upper+lower-.05,Math.hypot(dx,dy)));const knee=bend*Math.acos(Math.max(-1,Math.min(1,(distance*distance-upper*upper-lower*lower)/(2*upper*lower))));const hip=Math.atan2(-dx,dy)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee));return [hip*180/Math.PI,knee*180/Math.PI] as const;}
const rest:Pose={x:0,y:0,r:0,head:0,lean:0,sx:1,sy:1,shoulderL:21,shoulderR:-21,elbowL:-3,elbowR:3,hipL:3,hipR:-3,kneeL:-3,kneeR:3};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)};
type Frame=[number,Partial<Pose>];
function keyframes(t:number,frames:Frame[]):Pose{
 const full=frames.map(([at,p])=>[at,{...rest,...p}] as const);const index=full.findIndex(f=>f[0]>=t);
 if(index<=0)return full[index===0?0:full.length-1][1];
 const [a,p]=full[index-1],[b,q]=full[index];const u=ease((t-a)/(b-a));const out={...rest};for(const k of Object.keys(out) as (keyof Pose)[])out[k]=p[k]+(q[k]-p[k])*u;return out;
}
// The opening is a single non-looping performance; no pose resets at shot boundaries.
const HOST_PERFORMANCE:Frame[]=[
[0,{shoulderL:8,shoulderR:-8,hipL:12,hipR:-10,kneeL:9,kneeR:-9}],
[.06,{shoulderL:15,shoulderR:-6,hipL:-12,hipR:12,kneeL:10,kneeR:-12,y:-1}],
[.12,{shoulderL:6,shoulderR:-15,hipL:12,hipR:-10,kneeL:8,kneeR:-8,y:-1}],
[.19,{shoulderL:8,shoulderR:-8,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.24,{shoulderL:75,shoulderR:-8,elbowL:26,head:2,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.29,{shoulderL:78,shoulderR:-8,elbowL:10,head:1,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.34,{shoulderL:75,shoulderR:-8,elbowL:27,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.40,{shoulderL:8,shoulderR:-8,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.48,{shoulderL:5,shoulderR:-5,head:5,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.56,{shoulderL:5,shoulderR:-5,head:5,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.65,{shoulderL:8,shoulderR:-8,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.72,{shoulderL:48,shoulderR:-20,elbowL:12,elbowR:9,head:-3,hipL:1,hipR:-1,kneeL:0,kneeR:0}],
[.79,{shoulderL:12,shoulderR:-14,hipL:12,hipR:-12,kneeL:10,kneeR:-8,lean:5}],
[.85,{shoulderL:25,shoulderR:-14,elbowL:35,elbowR:-24,hipL:-19,hipR:18,kneeL:18,kneeR:-18,lean:9}],
[.91,{shoulderL:28,shoulderR:-30,elbowL:22,elbowR:-18,hipL:16,hipR:-16,kneeL:-22,kneeR:22,y:5,lean:6}],
[.96,{shoulderL:73,shoulderR:-58,elbowL:20,elbowR:-15,hipL:-12,hipR:12,kneeL:24,kneeR:-22,y:-11,lean:8}],
[1,{shoulderL:66,shoulderR:-50,elbowL:16,elbowR:-14,hipL:-10,hipR:10,kneeL:18,kneeR:-18,y:-12,lean:8}]
];
const JUMP:Frame[]=[[0,{}],[.16,{y:9,sx:1.09,sy:.92,hipL:25,hipR:-25,kneeL:-40,kneeR:40,shoulderL:42,shoulderR:-42,head:5}],[.42,{y:-31,sx:.96,sy:1.04,shoulderL:145,shoulderR:-145,elbowL:-25,elbowR:25,hipL:-22,hipR:22,kneeL:55,kneeR:-55,head:-4}],[.68,{y:-21,shoulderL:95,shoulderR:-95,hipL:-15,hipR:15,kneeL:25,kneeR:-25}],[.85,{y:7,sx:1.09,sy:.93,hipL:25,hipR:-25,kneeL:-35,kneeR:35}],[1,{}]];
const ROLL:Frame[]=[[0,{}],[.2,{y:15,r:18,lean:10,sx:1.04,sy:.86,shoulderL:75,shoulderR:-75,elbowL:45,elbowR:-45,hipL:35,hipR:-35,kneeL:-70,kneeR:70,head:8}],[.48,{r:175,y:14,sx:.88,sy:.88,shoulderL:90,shoulderR:-90,elbowL:55,elbowR:-55,hipL:50,hipR:-50,kneeL:-75,kneeR:75}],[.76,{r:330,y:14,sx:.94,sy:.87,shoulderL:60,shoulderR:-60,hipL:35,hipR:-35,kneeL:-55,kneeR:55}],[1,{r:360}]];
const THROW:Frame[]=[[0,{shoulderL:35,elbowL:65,head:6}],[.25,{y:5,lean:-9,shoulderL:30,elbowL:90,head:8}],[.48,{y:-5,lean:8,shoulderL:155,elbowL:12,head:-8}],[.7,{shoulderL:105,elbowL:35,head:-10}],[1,{shoulderL:35,elbowL:65}]];
export function poseAt(motion:string,p:number):Pose{
 const t=clamp(p),w=Math.sin(t*2*Math.PI),q=Math.sin(t*4*Math.PI),h=Math.sin(t*Math.PI),v={...rest};
 switch(motion){
 case 'cinematic-host':return keyframes(t,HOST_PERFORMANCE);
 case 'film-conduct':{const up=ease(t/.12),down=1-ease((t-.86)/.14),lift=up*down;v.shoulderL=12+126*lift+5*w*lift;v.shoulderR=-12-126*lift+5*w*lift;v.elbowL=8*lift;v.elbowR=-8*lift;v.head=-4*lift+2*w;v.hipL=1;v.hipR=-1;v.kneeL=0;v.kneeR=0;break;}
 case 'jump':case 'hop':case 'bounce':return keyframes(t,JUMP);
 case 'roll':return keyframes(t,ROLL);
 case 'throw':return keyframes(t,THROW);
 case 'crawl':{const n=ease(t/.18)*ease((1-t)/.18);v.r=72*n;v.y=15*n;v.head=-18*n;v.shoulderL=45*n+35*q*n;v.shoulderR=-45*n+35*q*n;v.elbowL=65*n;v.elbowR=-65*n;v.hipL=28*q*n;v.hipR=-28*q*n;v.kneeL=70*n;v.kneeR=-70*n;v.sy=1-.13*n;break;}
 case 'walk':case 'run':case 'moonwalk':case 'sneak':{const a=motion==='run'?52:motion==='sneak'?23:35;v.hipL=a*w;v.hipR=-a*w;v.kneeL=48*Math.max(0,-w);v.kneeR=-48*Math.max(0,w);v.shoulderL=-a*w;v.shoulderR=a*w;v.elbowL=motion==='run'?65:22;v.elbowR=-v.elbowL;v.y=-5*Math.abs(w);v.lean=motion==='run'?13:motion==='sneak'?19:4;v.head=-v.lean*.4+2*q;break;}
 case 'land':case 'squat':case 'sit':v.y=13*h;v.sy=1-.12*h;v.sx=1+.07*h;v.hipL=30*h;v.hipR=-30*h;v.kneeL=-52*h;v.kneeR=52*h;v.shoulderL=35*h;v.shoulderR=-35*h;break;
 case 'stand':v.y=10*(1-t);v.sy=.9+.1*t;break;
 case 'turn':case 'spin':v.r=360*ease(t);v.head=5*w;v.y=-4*h;break;
 case 'kick':case 'cancan':v.hipL=-95*Math.max(0,w);v.hipR=95*Math.max(0,-w);v.kneeL=35*Math.max(0,-w);v.kneeR=-35*Math.max(0,w);v.shoulderL=65;v.shoulderR=-65;v.lean=9*w;v.head=-5*w;break;
 case 'fall':v.r=90*ease(t);v.y=12*ease(t);v.shoulderL=75*h;v.shoulderR=-75*h;break;
 case 'slide':case 'dodge':v.x=16*w;v.lean=23*w;v.y=6*h;v.kneeL=30*h;v.kneeR=-30*h;break;
 case 'balance':v.lean=13*w;v.head=-9*w;v.shoulderL=85;v.shoulderR=-85;v.hipL=12*w;v.hipR=-12*w;break;
 case 'stretch':case 'lift':case 'salute':v.shoulderL=motion==='salute'?135:155*h;v.shoulderR=motion==='salute'?-12:-155*h;v.elbowL=motion==='salute'?55:12;v.head=-6*h;v.sy=1+.035*h;break;
 case 'catch':v.shoulderL=125*h;v.shoulderR=-125*h;v.elbowL=45*h;v.elbowR=-45*h;v.head=-8*h;v.y=5*h;break;
 case 'eat':case 'chew':v.shoulderL=-110+4*q;v.elbowL=-42+7*q;v.head=3*q;v.y=-1.2*Math.abs(q);v.sy=1+.015*q;break;
 case 'audio-phone':{const lift=.74+.26*ease(t/.36);v.shoulderL=105+35*lift;v.elbowL=12+12*lift;v.shoulderR=-18;v.head=-6*lift;break;}
 case 'audio-mallet':{v.shoulderL=43+14*w;v.elbowL=12-15*w;v.shoulderR=-18;v.head=3*w;break;}
 case 'audio-fart':{v.y=5+5*h;v.sy=1-.065*h;v.lean=7+8*h;v.head=-6-4*h;v.shoulderL=30+12*h;v.shoulderR=-27;v.elbowL=40;v.elbowR=-32;break;}
 case 'play':case 'tap':v.shoulderL=65+22*q;v.shoulderR=-65+22*q;v.elbowL=28+18*q;v.elbowR=-28+18*q;v.head=3*w;break;
 case 'hold':v.shoulderL=40;v.shoulderR=-40;v.elbowL=65;v.elbowR=-65;v.head=3*w;break;
 case 'point':v.shoulderL=100;v.elbowL=8;v.head=-5+3*w;break;
 case 'hide':v.y=16*h;v.sy=1-.16*h;v.shoulderL=80*h;v.shoulderR=-80*h;v.elbowL=70*h;v.elbowR=-70*h;break;
 case 'laugh':case 'cry':v.y=2.5*q;v.head=5*w;v.shoulderL=25+8*q;v.shoulderR=-25-8*q;break;
 case 'clap':v.shoulderL=55+12*q;v.shoulderR=-55-12*q;v.elbowL=85-20*q;v.elbowR=-85+20*q;v.head=3*w;break;
 case 'shock':v.y=-10*h;v.shoulderL=115*h;v.shoulderR=-115*h;v.head=-8*h;v.sy=1+.04*h;break;
 case 'cheer':case 'celebrate':v.y=-14*Math.abs(w);v.shoulderL=110+6*q;v.shoulderR=-110+6*q;v.elbowL=8+4*w;v.elbowR=-8+4*w;v.head=6*w;v.hipL=15*w;v.hipR=-15*w;break;
 case 'angry':v.lean=3*q;v.shoulderL=35;v.shoulderR=-35;v.head=4*q;break;
 case 'shy':case 'sad':v.head=-9*h;v.y=4*h;v.shoulderL=24;v.shoulderR=-24;v.elbowL=38;v.elbowR=-38;break;
 case 'nod':v.head=8*w;v.sy=1-.025*Math.abs(w);break;
 case 'shake':v.head=12*q;break;
 case 'wave':case 'greet':v.shoulderL=105+5*w;v.elbowL=12+12*q;v.head=5*w;v.y=-2*h;break;
 case 'step':case 'shuffle':v.x=9*w;v.hipL=38*w;v.hipR=-38*w;v.kneeL=30*Math.max(0,-w);v.kneeR=-30*Math.max(0,w);v.head=-4*w;break;
 case 'twist':case 'disco':case 'swing':v.lean=13*w;v.shoulderL=80+55*w;v.shoulderR=-80+55*w;v.elbowL=35+20*q;v.elbowR=-35+20*q;v.hipL=25*w;v.hipR=-25*w;v.kneeL=25*Math.max(0,w);v.kneeR=-25*Math.max(0,-w);v.head=-8*w;v.y=-4*Math.abs(w);break;
 case 'bow':v.lean=24*h;v.head=14*h;v.y=5*h;break;
 case 'formal-bow':{const b=ease(t/.30)*ease((1-t)/.32);v.head=0;v.shoulderL=12+12*b;v.shoulderR=-13-10*b;v.elbowL=-5;v.elbowR=5;break;}
 case 'present':{const b=ease(t/.25);v.shoulderL=112*b;v.shoulderR=-70*b;v.elbowL=12;v.elbowR=-18;v.head=-4*b;break;}
 case 'enter':v.x=-27*(1-ease(t));v.sx=v.sy=.7+.3*ease(t);break;
 case 'exit':v.x=27*ease(t);v.sx=v.sy=1-.3*ease(t);break;
 case 'teleport':v.sx=v.sy=.2+.8*Math.abs(2*t-1);break;
 case 'zoom':v.sx=v.sy=1+.12*h;break;
 case 'reveal':v.sx=v.sy=.85+.15*ease(t);v.shoulderL=100*h;v.shoulderR=-100*h;break;
 default:v.y=-1.6*h;v.sy=1+.015*h;v.head=1.8*w;v.shoulderL=12+2*w;v.shoulderR=-12-2*w;
 }return v;
}
const SHOULDER={left:65,right:95,y:135,upper:19,lower:17,width:13};
const durations:Record<string,number>={'audio-phone':1150,'audio-mallet':870,'audio-fart':1630,idle:2700,breathe:3200,blink:2100,walk:1050,run:650,jump:1350,roll:1600,crawl:1800,chew:780,wave:1900,greet:1900,'formal-bow':1500,'cinematic-host':7600,'film-conduct':12000,present:900,cheer:1600,cancan:1350,disco:1800,throw:1450,catch:1200};
const palette:Record<string,[string,string]>={basic:['#536483','#17243d'],suit:['#526075','#202939'],tuxedo:['#35434d','#101c27'],sport:['#40a5d7','#20547d'],detective:['#ad8d64','#66523d'],diver:['#439aa7','#254c63'],pajamas:['#a48eca','#5b5186'],chef:['#f5f2ed','#b3bac7'],magician:['#8b62a9','#3c2a66'],dance:['#d06b9b','#653970'],hero:['#e4686a','#9e304c']};
const validFace=(f:string)=>FACES.includes(f as typeof FACES[number])?f:'neutral';
// Some original stickers include a hand, a fork or symbols. UI uses them unaltered; full-body animation crops the shoulder strip and uses the existing clean expressions where necessary.
const rigFaces:Record<string,string>={cheer:'laugh',eating:'sulky',thinking:'neutral',wink:'smile',shock:'surprise',sleep:'smile'};
export function Portrait({face='smile',className='',cleanFace=false}:{face?:string;className?:string;cleanFace?:boolean}){const uid=useId().replace(/:/g,'_');const f=validFace(face);const top=['neutral','smile','laugh'].includes(f)?2:10;return <svg className={'jb-portrait '+className} viewBox="0 0 328 300" aria-hidden="true" focusable="false"><defs><clipPath id={uid+'portrait'}><path d={cleanFace&&f==='smile'?CLEAN_SMILE_HEAD:cleanFace&&f==='laugh'?CLEAN_LAUGH_HEAD:'M0 '+top+' H328 V190 H'+(f==='amazed'?308:328)+' V300 H0Z'}/></clipPath></defs><image href={ROOT+'faces/'+f+'.webp'} width="328" height="300" clipPath={'url(#'+uid+'portrait)'}/></svg>;}
// Pixel-coordinate jaw contours traced from each original 328px sticker.
// Only the head is retained; the source hoodie and neck are never composited into the rig.
const CLEAN_SMILE_HEAD='M52 119 C49 64 72 29 113 15 C150 0 199 0 240 19 C278 38 297 76 294 124 L282 171 Q298 180 290 205 Q284 225 260 229 Q249 252 226 265 Q201 277 177 275 Q148 276 123 265 Q103 253 96 238 Q76 237 65 219 Q55 202 62 184 L67 172 Z';
// The title portrait excludes the source sticker's yellow rays, neighboring pixels and hoodie.
const CLEAN_LAUGH_HEAD='M47 120 C42 83 58 46 89 26 C119 7 161 3 188 5 C228 7 259 20 279 46 C296 65 302 94 297 128 L280 176 Q293 183 286 208 Q279 227 258 234 Q249 253 225 267 Q202 279 177 277 Q149 279 125 266 Q104 254 94 239 Q76 237 65 222 Q54 204 62 185 L67 174 Z';
const JAWS:Record<string,string>={
 neutral:'M0 5H328V218H277Q268 233 255 236Q249 251 226 263Q202 276 177 274Q149 275 123 264Q102 253 94 238Q77 236 63 218H0Z',
 smile:'M0 5H328V218H278Q269 233 257 236Q250 253 226 265Q201 277 177 275Q148 276 123 265Q103 253 96 238Q80 236 63 218H0Z',
 laugh:'M0 5H328V222H277Q264 238 254 240Q246 256 226 266Q202 277 184 277Q155 278 126 266Q106 256 96 241Q78 236 61 222H0Z',
 surprise:'M0 10H328V219H278Q265 236 257 239Q249 257 229 270Q203 283 179 282Q151 282 125 270Q104 258 96 238Q79 235 63 219H0Z',
 shy:'M0 10H328V233H273Q264 247 252 249Q243 264 224 274Q197 285 176 282Q151 283 125 273Q103 262 95 248Q76 244 59 233H0Z',
 angry:'M0 10H328V219H279Q269 233 265 236Q256 253 238 266Q211 276 185 274Q157 276 132 266Q111 255 101 238Q82 235 68 219H0Z',
 sulky:'M0 10H328V222H278Q265 237 258 241Q250 255 231 263Q205 273 180 272Q150 274 125 263Q105 254 97 241Q79 237 64 222H0Z',
 sad:'M0 10H328V217H274Q260 234 248 237Q239 253 216 265Q190 273 169 272Q140 273 116 262Q97 252 87 236Q70 232 58 217H0Z',
 cry:'M0 10H328V220H274Q260 236 254 239Q246 255 225 267Q201 276 174 274Q145 275 121 265Q98 254 86 240Q70 236 56 220H0Z',
 amazed:'M0 5H308V217H267Q255 229 244 232Q233 246 219 255Q198 265 174 264Q147 265 124 254Q104 244 91 231Q72 230 61 217H0Z'
};
export type CharacterFilmFrame=(now:number,w:number,h:number)=>void;
export function Character({face='neutral',costume='basic',motion='idle',prop='',effect='',hand='relaxed',speed=1,direction=1,progress,small=false,hatColor,badge,jerseyColor,smoothTransitions=false,once=false,cleanFace=false,cinematicStart,filmClock,registerFilmFrame,holiday}:{face?:string;costume?:string;motion?:string;prop?:string;effect?:string;hand?:string;speed?:number;direction?:number;progress?:number;small?:boolean;hatColor?:string;badge?:'star'|'moon';jerseyColor?:string;smoothTransitions?:boolean;once?:boolean;cleanFace?:boolean;cinematicStart?:number;filmClock?:()=>number;registerFilmFrame?:(paint:CharacterFilmFrame)=>()=>void;holiday?:HolidayProfile}){
 const uid=useId().replace(/:/g,'_');const refs=useRef<Record<string,SVGGElement|null>>({});const shadow=useRef<SVGEllipseElement>(null);const characterSvg=useRef<SVGSVGElement>(null);const limbs=useRef<Record<string,SVGPathElement|null>>({});
 const displayedFilmFace=useRef('neutral');const requestedFilmFace=useRef('');
 const lastPose=useRef<{pose:Pose;ankleL:number;ankleR:number;formal:number;follow:number}|null>(null);
 const attach=(key:string)=>(node:SVGGElement|null)=>{refs.current[key]=node};
 const transform=(key:string,value:string)=>refs.current[key]?.setAttribute('transform',value);
 useEffect(()=>{let id=0;const start=motion==='cinematic-host'&&cinematicStart!==undefined?cinematicStart:performance.now(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(motion==='film-host')primeFilmFaces();
 const filmSvg=motion==='film-host'?characterSvg.current:null,filmStage=filmSvg?.closest('.hero-opening');let filmW=filmStage?.clientWidth||914,filmH=filmStage?.clientHeight||411;const measureFilm=()=>{filmW=filmStage?.clientWidth||914;filmH=filmStage?.clientHeight||411;};const filmObserver=filmStage&&!registerFilmFrame?new ResizeObserver(measureFilm):null;if(filmStage)filmObserver?.observe(filmStage);
 const filmNodes=new Map<string,Element|null>();const filmNode=(selector:string)=>{if(!filmNodes.has(selector))filmNodes.set(selector,filmSvg?.querySelector(selector)??null);return filmNodes.get(selector);};const featureLayers=filmSvg?.querySelectorAll<SVGGElement>('[data-feature]');
 const previous=smoothTransitions?lastPose.current:null;
 const render=(now:number)=>{const elapsed=Math.max(0,now-start)*speed/(durations[motion]||1700);const hostTime=elapsed*7600;const cinematicTime=hostTime<4250?hostTime:hostTime<6250?4250:hostTime-2000;const t=reduced?0:progress??(motion==='cinematic-host'?clamp(cinematicTime/5600):once?Math.min(1,elapsed):elapsed%1);const p=poseAt(motion,t);
 const filmT=filmClock?.()??0,fw=filmW,fh=filmH,film=motion==='film-host'?filmPoseAt(filmT,fw,fh):null;
 if(film){const lift=film.lift;p.x=0;p.y=film.y;p.r=0;p.lean=film.lean;p.head=film.head;p.sx=p.sy=1;p.shoulderL=film.shoulderL;p.shoulderR=film.shoulderR;p.elbowL=film.elbowL;p.elbowR=film.elbowR;p.hipL=film.brace.hipL;p.hipR=film.brace.hipR;p.kneeL=film.brace.kneeL;p.kneeR=film.brace.kneeR;if(filmT<ARRIVAL_END){const step=arrivalLegsAt(filmT);p.hipL=step.left.hip;p.kneeL=step.left.knee;p.hipR=step.right.hip;p.kneeR=step.right.knee;}characterSvg.current?.setAttribute('data-film-brace',film.brace.lowering.toFixed(3));characterSvg.current?.setAttribute('data-conducting',lift>.35?'true':'false');const desired=hostFaceAt(filmT);if(desired!==requestedFilmFace.current||displayedFilmFace.current!==desired){requestedFilmFace.current=desired;const source=desired==='effort'?'sulky':desired==='calm'?'smile':desired;if(desired==='neutral'||decodedFilmFaces.has(source)||((filmFaceImages.get(source)?.naturalWidth??0)>0&&filmFaceImages.get(source)?.complete))displayedFilmFace.current=desired;}const visible=displayedFilmFace.current;const breathVisual=breathVisualAt(filmT),isCalm=visible==='calm';const concentration=isCalm&&decodedFilmFaces.has('sulky')?Math.min(1,.82+.18*summonActingAt(filmT).focus-.12*breathVisual.mouth):0;
 const mouthReady=isCalm&&decodedFilmFaces.has('sulky');const mouth=mouthReady?breathVisual.mouth:0,air=mouthReady?breathVisual.air:0;
 const svg=characterSvg.current;
 filmNode('[data-exhale-mouth]')?.setAttribute('opacity',mouth.toFixed(3));
 filmNode('[data-breath-air]')?.setAttribute('opacity',air.toFixed(3));
 filmNode('[data-breath-wind]')?.setAttribute('transform','translate('+(8+breathVisual.travel*30)+' '+(3+breathVisual.travel*8)+') scale('+(0.68+breathVisual.travel*.65)+')');
 filmNode('[data-breath-cloud="near"]')?.setAttribute('transform','translate('+(22+breathVisual.travel*72)+' '+(8+breathVisual.travel*22)+') scale('+(.34+breathVisual.travel*.65)+')');
 filmNode('[data-breath-cloud="far"]')?.setAttribute('transform','translate('+(40+breathVisual.travel*98)+' '+(3+breathVisual.travel*13)+') scale('+(.25+breathVisual.travel*.78)+')');
 svg?.setAttribute('data-film-mouth',isCalm?(mouth>.25?'pursed':'pressed'):visible);
 svg?.setAttribute('data-film-air',air.toFixed(3));const brow=filmNode('[data-summon-brow]');
 brow?.setAttribute('opacity',concentration.toFixed(3));
 if(isCalm&&brow){
  const press=reduced?0:summonActingAt(filmT).focus;
  brow.setAttribute('transform','translate(0 '+(2.4*press-1.6*breathVisual.mouth).toFixed(2)+')');
 }
 characterSvg.current?.setAttribute('data-summon-focus',concentration.toFixed(3));for(const layer of featureLayers??[]){const show=layer.dataset.feature===visible?'visible':'hidden';if(layer.getAttribute('visibility')!==show)layer.setAttribute('visibility',show);}characterSvg.current?.setAttribute('data-film-face',visible);const heat=effortActingAt(filmT),flush=visible==='effort'?heat.flush:0;filmNode('[data-effort-flush]')?.setAttribute('opacity',flush.toFixed(3));filmNode('[data-effort-heat-gradient]')?.setAttribute('y2',heat.heatFront.toFixed(2));characterSvg.current?.setAttribute('data-effort-heat-front',heat.heatFront.toFixed(2));characterSvg.current?.setAttribute('data-effort-flush-level',flush.toFixed(3));characterSvg.current?.setAttribute('data-film-arms',Math.abs(p.shoulderL-9)<.1&&Math.abs(p.shoulderR+9)<.1?'rest':lift>.8?'assemble':'present');}
 // The host summons and conducts the game world, with both open hands above shoulder level.
 const conduct=motion==='cinematic-host'&&!reduced?orbitCue(hostTime/1000):{lift:0,angle:0,sweep:0};
 if(motion==='film-conduct')characterSvg.current?.setAttribute('data-conducting',t>.055&&t<.97?'true':'false');
  if(motion==='cinematic-host'){const {lift,sweep}=conduct;p.shoulderL+=(119+8*sweep-p.shoulderL)*lift;p.shoulderR+=(-119+8*sweep-p.shoulderR)*lift;p.elbowL+=(13+5*sweep-p.elbowL)*lift;p.elbowR+=(-13+5*sweep-p.elbowR)*lift;p.head+=(-2+2*sweep-p.head)*lift;characterSvg.current?.setAttribute('data-conducting',lift>.35?'true':'false');}
 const gait=['walk','run','moonwalk','sneak','step','shuffle'].includes(motion);const grounded=['audio-phone','audio-mallet','audio-fart','idle','breathe','blink','wave','greet','hold','point','play','tap','eat','chew','laugh','cry','clap','angry','shy','sad','nod','shake','salute','bow','formal-bow','present','balance','disco','twist','swing','land','squat','sit'].includes(motion);
 let ankleL=0,ankleR=0;const phase=t*2*Math.PI;
 if(gait){const stride=motion==='run'?17:motion==='sneak'?7:12;const stridePhase=(t%1+1)%1;const step=(offset:number)=>{const z=(stridePhase+offset)%1;return z<.57?{x:stride*(1-2*z/.57),lift:0}:{x:stride*(-1+2*(z-.57)/.43),lift:Math.sin(Math.PI*(z-.57)/.43)*(motion==='run'?13:8)};};const l=step(0),r=step(.5);p.x=2.5*Math.sin(phase);const maxY=(dx:number)=>Math.sqrt(Math.max(1,36.7*36.7-dx*dx));p.y=Math.max(2+2*Math.cos(phase*2),36-l.lift-maxY(l.x-p.x),36-r.lift-maxY(r.x-p.x));p.lean=(motion==='run'?11:4)+3*Math.sin(phase);p.head=-p.lean*.55+2*Math.sin(phase-.5);p.shoulderL=23*Math.sin(phase+.65);p.shoulderR=-23*Math.sin(phase+.65);p.elbowL=25+12*Math.sin(phase+.9);p.elbowR=-25+12*Math.sin(phase+.9);const a=legIK(l.x-p.x,36-p.y-l.lift,1),b=legIK(r.x-p.x,36-p.y-r.lift,-1);p.hipL=a[0];p.kneeL=a[1];p.hipR=b[0];p.kneeR=b[1];ankleL=-a[0]-a[1];ankleR=-b[0]-b[1];}
 else if(['idle','breathe','blink'].includes(motion)){// Resting stance: stable feet and nearly straight knees, with breathing confined to the chest/head.
 p.x=0;p.y=0;p.r=0;p.lean=0;p.sx=1;p.sy=1;p.head=.65*Math.sin(phase);p.shoulderL=21+1.2*Math.sin(phase);p.shoulderR=-21-1.2*Math.sin(phase);p.elbowL=-3;p.elbowR=3;p.hipL=3;p.hipR=-3;p.kneeL=-3;p.kneeR=3;ankleL=0;ankleR=0;
 }else if(grounded){p.x+=1.4*Math.sin(phase);const maxDy=Math.sqrt(Math.max(1,36.7*36.7-(p.x/p.sx)**2));p.y=Math.max(p.y+2,21-p.sy*(maxDy-16));const dy=(204-p.y-183)/p.sy+183-167;const a=legIK(-p.x/p.sx,dy,1),b=legIK(-p.x/p.sx,dy,-1);p.hipL=a[0];p.kneeL=a[1];p.hipR=b[0];p.kneeR=b[1];ankleL=-a[0]-a[1];ankleR=-b[0]-b[1];}
 // Continuous sleeve/trouser paths share their shoulder and hip anchors with the torso.
 if(film){ankleL=-(p.hipL+p.kneeL);ankleR=-(p.hipR+p.kneeR);}
 let follow=film?0:Math.sin(phase-.65),formal=motion==='cinematic-host'?.92*ease((t-.40)/.08)*ease((.65-t)/.09):motion==='formal-bow'?ease(t/.30)*ease((1-t)/.32):0;
 if(motion==='cinematic-host'){const planted=ease((t-.12)/.07)*ease((.85-t)/.07);p.x*=1-planted;p.y*=1-planted;p.hipL+=(1-p.hipL)*planted;p.hipR+=(-1-p.hipR)*planted;p.kneeL*=1-planted;p.kneeR*=1-planted;ankleL=-(p.hipL+p.kneeL);ankleR=-(p.hipR+p.kneeR);follow=0;}
 if(previous&&!reduced){const blend=ease((now-start)/260);for(const k of Object.keys(p) as (keyof Pose)[])p[k]=previous.pose[k]+(p[k]-previous.pose[k])*blend;ankleL=previous.ankleL+(ankleL-previous.ankleL)*blend;ankleR=previous.ankleR+(ankleR-previous.ankleR)*blend;formal=previous.formal+(formal-previous.formal)*blend;follow=previous.follow+(follow-previous.follow)*blend;}
 lastPose.current={pose:{...p},ankleL,ankleR,formal,follow};
 // Keep the whole body in the frame as a dance spin crosses the horizontal.
 const spinning=motion==='spin'&&costume==='dance';
 if(spinning){
  const fit=1-.29*Math.abs(Math.sin(p.r*Math.PI/180));
  p.sx*=fit;p.sy*=fit;
 }
 const pivot=spinning?101:motion==='roll'?112:motion==='crawl'?124:183;transform('root','translate('+p.x+' '+p.y+') translate(80 '+pivot+') rotate('+p.r+') scale('+direction*p.sx+' '+p.sy+') translate(-80 -'+pivot+')');
 transform('torso','translate(80 164) scale('+(1+.045*formal)+' '+(1-.29*formal)+') translate(-80 -164) rotate('+p.lean+' 80 164)');transform('head',film?'translate('+(film.lookX*5)+' '+(film.lookY*3+film.breath.headY)+') rotate('+p.head+' 80 82) translate(80 82) scale('+(1-.075*Math.abs(film.lookX))+' '+(1-.035*Math.abs(film.lookY))+') translate(-80 -82)':'translate(0 '+(formal*9)+') rotate('+p.head+' 80 122)');if(film){characterSvg.current?.setAttribute('data-film-breath-in',film.breath.inhale.toFixed(3));characterSvg.current?.setAttribute('data-film-breath-out',film.breath.exhale.toFixed(3));characterSvg.current?.setAttribute('data-film-look-x',film.lookX.toFixed(3));characterSvg.current?.setAttribute('data-film-look-y',film.lookY.toFixed(3));}
 const advance=(x:number,y:number,len:number,deg:number)=>{const a=deg*Math.PI/180;return [x-len*Math.sin(a),y+len*Math.cos(a)] as const;};
 const line=(key:string,d:string)=>{limbs.current[key]?.setAttribute('d',d);limbs.current[key+'-shade']?.setAttribute('d',d);};
 for(const [side,x,a,b] of [['l',SHOULDER.left,p.shoulderL,p.elbowL],['r',SHOULDER.right,p.shoulderR,p.elbowR]] as const){
  if(film){
   const j=armJointsAt(filmT,side==='l'?-1:1,fw,fh);
   // Continuous unoutlined textile connects the chest, shoulder, elbow and wrist.
   transform('film-upper-'+side,'translate('+j.sx+' '+j.sy+') rotate('+j.a+')');
   transform('film-lower-'+side,'translate('+j.ex+' '+j.ey+') rotate('+(j.a+j.b)+')');
   const sleeve=filmSleeveAt(filmT,side==='l'?-1:1,fw,fh);line('film-shoulder-'+side,sleeve.shoulder);line('film-sleeve-'+side,sleeve.main);
   transform('film-cuff-'+side,'translate('+j.wx+' '+j.wy+') rotate('+(j.a+j.b)+')');
   transform('front-hand'+side,'translate('+j.wx+' '+j.wy+') rotate('+(j.a+j.b)+')');
   refs.current['front-'+side]?.setAttribute('visibility','visible');
   refs.current['front-hand'+side]?.setAttribute('data-film-palm',side);
   const openness=filmHandOpenAt(filmT,side==='l'?-1:1);limbs.current['film-hand-'+side]?.setAttribute('d',filmHandPath(openness,side==='l'?-1:1));refs.current['front-hand'+side]?.setAttribute('data-hand-open',openness.toFixed(3));characterSvg.current?.setAttribute('data-film-strain',film.strain.toFixed(3));
   continue;
  }
  const y=SHOULDER.y,reach=1+.33*conduct.lift,e=advance(x,y,SHOULDER.upper*reach,a),w=advance(e[0],e[1],SHOULDER.lower*reach,a+b);
  const attachX=side==='l'?69:91;
  // Keep the sleeve root inside the chest; the rounded stroke continues smoothly through the elbow.
  line('arm'+side,'M'+attachX+' 133 Q'+x+' '+y+' '+(x+(e[0]-x)*.4)+' '+(y+(e[1]-y)*.4)+' L'+(e[0]+(x-e[0])*.3)+' '+(e[1]+(y-e[1])*.3)+' Q'+e[0]+' '+e[1]+' '+(e[0]+(w[0]-e[0])*.3)+' '+(e[1]+(w[1]-e[1])*.3)+' L'+w[0]+' '+w[1]);
  const handTransform='translate('+w[0]+' '+w[1]+') rotate('+(a+b+(side==='l'?1:-1)*follow*4)+')';
  transform('hand'+side,handTransform);transform('front-hand'+side,handTransform);if(film){refs.current['front-hand'+side]?.setAttribute('data-film-palm',side);}
  // Raised forearms can pass in front of the head; the shoulder remains behind the torso.
  const foreground=motion==='audio-mallet'&&side==='l'||w[1]<SHOULDER.y+2&&(motion==='cinematic-host'||motion==='film-host'||smoothTransitions||['audio-phone','cheer','celebrate','wave','greet','eat','chew','throw','catch','lift','stretch','salute','jump','hop','bounce','shock','hide','disco','twist','swing','reveal','point','present'].includes(motion));
  line('front-arm'+side,'M'+(e[0]+(x-e[0])*.18)+' '+(e[1]+(y-e[1])*.18)+' Q'+e[0]+' '+e[1]+' '+(e[0]+(w[0]-e[0])*.35)+' '+(e[1]+(w[1]-e[1])*.35)+' L'+w[0]+' '+w[1]);
  refs.current['front-'+side]?.setAttribute('visibility',foreground?'visible':'hidden');
  refs.current['hand'+side]?.setAttribute('visibility',foreground?'hidden':'visible');
 }
 for(const [side,x,a,b,ankle] of [['l',68,p.hipL,p.kneeL,ankleL],['r',92,p.hipR,p.kneeR,ankleR]] as const){
  const y=167,e=advance(x,y,20,a),w=advance(e[0],e[1],17,a+b);
  line('leg'+side,film?fabricPath(x,160,e[0],e[1],w[0],w[1]-2):'M'+x+' 160 L'+x+' '+y+' L'+(e[0]+(x-e[0])*.22)+' '+(e[1]+(y-e[1])*.22)+' Q'+e[0]+' '+e[1]+' '+(e[0]+(w[0]-e[0])*.22)+' '+(e[1]+(w[1]-e[1])*.22)+' L'+w[0]+' '+w[1]);
  transform('foot'+side,'translate('+w[0]+' '+w[1]+') rotate('+(a+b+ankle)+')');
 }
 shadow.current?.setAttribute('rx',String(30-Math.min(12,Math.max(0,-p.y)*.3)));shadow.current?.setAttribute('opacity',String(.19-Math.min(.1,Math.max(0,-p.y)*.003)));
 if(progress===undefined&&!reduced&&!registerFilmFrame)id=requestAnimationFrame(render);
 };render(start);const unregister=motion==='film-host'?registerFilmFrame?.((now,w,h)=>{filmW=w;filmH=h;render(now);characterSvg.current?.setAttribute('data-film-frame',String(filmClock?.().toFixed(2)));}):undefined;return()=>{unregister?.();filmObserver?.disconnect();cancelAnimationFrame(id);};},[motion,speed,direction,progress,smoothTransitions,once,cinematicStart,filmClock,registerFilmFrame]);
 const fixedHead=motion==='film-host',headFace=validFace(rigFaces[face]||face);const faceCenters:Record<string,number>={neutral:175,smile:175,laugh:179,surprise:176,shy:174,angry:183,sulky:179,sad:169,cry:173,amazed:173};const headX=80-(fixedHead?175:(faceCenters[headFace]||175))*.44;const chinOffset=fixedHead?0:headFace==='amazed'?4:headFace==='shy'||headFace==='surprise'?-2:0;
 const [light,dark]=jerseyColor?[jerseyColor,jerseyColor]:holiday?[holiday.color,holiday.color]:(palette[costume]||palette.basic);
 const fill=(n:string)=>'url(#'+uid+n+')';
 const asset=(folder:string,name:string,x:number,y:number,w:number,h:number)=><image href={ROOT+folder+'/'+name} x={x} y={y} width={w} height={h}/>;
 const skin=fill('skin'),cloth=fill('cloth'),pants=fill('pants'),shoe=fill('shoe');
 const segment=(key:string,d:string,color:string,width:number,shade:string)=><><path ref={node=>{limbs.current[key+'-shade']=node;}} d={d} fill="none" stroke={shade} strokeWidth={width+(key.includes('arm')?.65:1.4)} strokeLinecap="round" strokeLinejoin="round"/><path ref={node=>{limbs.current[key]=node;}} d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"/></>;
 const leg=(left:boolean)=>{const x=left?68:92,k=left?'l':'r';return <g>{segment('leg'+k,'M'+x+' 160V204',pants,motion==='film-host'?15.4:17,motion==='film-host'?'#182533':'#26354a')}<g ref={attach('foot'+k)} data-film-shoe={motion==='film-host'?k:undefined} transform={'translate('+x+' 204)'}><path d="M-8 -4Q0 -7 7 -3L10 3Q11 9 6 10H-8Q-11 7-8 -4Z" fill={shoe} stroke="#172234" strokeWidth="1.2"/><path d="M-8 7H8" stroke={costume==='tuxedo'?'#6e7880':'#bdc5d4'} strokeWidth={costume==='tuxedo'?1:2} strokeLinecap="round"/></g></g>};
 const handArt=(left:boolean)=><><path className="jb-hand-relaxed" d="M-6 -2Q-9 5-5 10Q0 14 5 10Q9 5 5 -2Z" fill={skin} stroke="#ba8065" strokeWidth=".8"/>{(motion==='cinematic-host'||motion==='film-conduct'||motion==='film-host')&&<path className="jb-hand-conductor" d="M-5 -2 L-7 3 Q-12 5 -10 8 Q-8 9 -5 6 L-5 16 Q-4 19 -2 16 L-1 9 L0 19 Q2 22 3 18 L3 9 L5 17 Q7 19 8 15 L7 7 Q11 12 12 9 L8 2 Q6 -2 3 -3Z" fill={skin} stroke="#ba8065" strokeWidth=".8"/>}{hand!=='relaxed'&&asset('hands',hand+'.svg',-10,-4,20,20)}{left&&prop&&(prop==='audio-phone'?<g data-audio-phone="true" transform="rotate(-150)"><rect x="-6" y="-18" width="12" height="33" rx="4" fill="#253849" stroke="#14232c" strokeWidth="1.2"/><rect x="-4" y="-13" width="8" height="18" rx="1.5" fill="#b9e1df"/><circle cy="10" r="1.3" fill="#d4e6e7"/></g>:prop==='audio-mallet'?<g data-audio-mallet="true"><path d="M0 2V20" stroke="#aa7046" strokeWidth="3.2" strokeLinecap="round"/><circle cy="23" r="4.2" fill="#e7bd67" stroke="#61472e" strokeWidth="1.2"/></g>:prop==='bag'?<g><path d="M-7 -10V-15Q0 -21 7 -15V-10" fill="none" stroke="#604735" strokeWidth="3"/><rect x="-13" y="-11" width="26" height="29" rx="7" fill="#ba8154" stroke="#604735" strokeWidth="1.5"/><rect x="-9" y="4" width="18" height="10" rx="3" fill="#e1ae7d" stroke="#604735"/></g>:asset('props',prop+'.svg',-16,-15,33,33))}</>;
 const frontArm=(left:boolean)=>{const k=left?'l':'r';
 if(motion==='film-host')return <g ref={attach('front-'+k)} className="jb-film-arm" visibility="hidden">
  <g ref={attach('film-upper-'+k)} data-film-upper={k}/><g ref={attach('film-lower-'+k)} data-film-lower={k}/>
  <g data-film-sleeve={k}><path ref={node=>{limbs.current['film-shoulder-'+k]=node;}} data-film-shoulder={k} d="M0 0" fill="none" stroke={cloth} strokeWidth="16.8" strokeLinecap="round" strokeLinejoin="round"/><path ref={node=>{limbs.current['film-sleeve-'+k]=node;}} data-film-sleeve-main={k} d="M0 0" fill="none" stroke={cloth} strokeWidth="13.0" strokeLinecap="round" strokeLinejoin="round"/></g>
  <g ref={attach('film-cuff-'+k)}><path d="M-5.4 -5Q0 -3.8 5.4 -5L5.1 .5Q0 1.5 -5.1 .5Z" fill="#fff4e2" stroke="#b4b5b7" strokeWidth=".45"/></g>
  <g ref={attach('front-hand'+k)} className="jb-raised-hand"><path ref={node=>{limbs.current['film-hand-'+k]=node;}} data-film-hand={k} d={filmHandPath(.07,left?-1:1)} fill={skin} stroke="#a96d53" strokeWidth=".75" strokeLinejoin="round"/></g>
 </g>;
 return <g ref={attach('front-'+k)} className="jb-raised-arm" visibility="hidden">{segment('front-arm'+k,'M0 0',cloth,SHOULDER.width,dark)}<g ref={attach('front-hand'+k)} className="jb-raised-hand">{handArt(left)}</g></g>;};
 const arm=(left:boolean)=>{const x=left?SHOULDER.left:SHOULDER.right,k=left?'l':'r',end=SHOULDER.y+SHOULDER.upper+SHOULDER.lower;return <g>{segment('arm'+k,'M'+(left?69:91)+' 133 Q'+x+' '+SHOULDER.y+' '+x+' '+(SHOULDER.y+7)+' V'+end,cloth,SHOULDER.width,dark)}<g ref={attach('hand'+k)} transform={'translate('+x+' '+end+')'}>{handArt(left)}</g></g>};
 return <svg ref={characterSvg} className={'jb-character'+(small?' jb-small':'')} viewBox="-12 -24 184 249" aria-hidden="true" focusable="false">
 <defs><linearGradient id={uid+'cloth'} gradientUnits="userSpaceOnUse" x1="48" y1="114" x2="113" y2="177"><stop stopColor={light}/><stop offset=".55" stopColor={light}/><stop offset="1" stopColor={dark}/></linearGradient><linearGradient id={uid+'pants'} gradientUnits="userSpaceOnUse" x1="56" y1="159" x2="105" y2="208"><stop stopColor={costume==='tuxedo'?'#39434e':'#53617a'}/><stop offset="1" stopColor={costume==='tuxedo'?'#111b25':'#202a3c'}/></linearGradient><linearGradient id={uid+'shoe'} x2="0" y2="1"><stop stopColor="#506078"/><stop offset="1" stopColor="#182231"/></linearGradient><linearGradient id={uid+'skin'} x2=".8" y2="1"><stop stopColor="#ffe1b5"/><stop offset="1" stopColor="#dc9d78"/></linearGradient><clipPath id={uid+'headclip'}><path d={fixedHead?JAWS.neutral:motion==='audio-fart'&&headFace==='shy'?JAWS.shy.replace('M0 10','M16 10').replace('H0Z','H16Z'):cleanFace&&headFace==='smile'?CLEAN_SMILE_HEAD:JAWS[headFace]||JAWS.neutral}/></clipPath><filter id={uid+'effort-feather'} filterUnits="userSpaceOnUse" x="75" y="108" width="200" height="174"><feGaussianBlur stdDeviation="3.2"/></filter><mask id={uid+'effort-face'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><path d="M98 145 Q97 127 123 123 Q149 120 176 122 Q208 120 236 124 Q254 127 254 147 L250 220 Q242 248 216 259 Q175 270 134 259 Q105 248 98 220 Z" fill="white" filter={'url(#'+uid+'effort-feather)'}/></mask><filter id={uid+'strain-soft'} filterUnits="userSpaceOnUse" x="68" y="110" width="222" height="152"><feGaussianBlur stdDeviation="6"/></filter><mask id={uid+'calm-upper'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><path d="M94 146 Q96 129 124 125 Q173 120 224 125 Q251 129 258 146 L254 188 Q244 202 219 204 L128 204 Q103 201 96 188Z" fill="white" filter={'url(#'+uid+'effort-feather)'}/></mask><filter id={uid+'calm-feather'} filterUnits="userSpaceOnUse" x="88" y="120" width="180" height="84"><feGaussianBlur stdDeviation="2.1"/></filter><mask id={uid+'summon-brows'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><g fill="white" filter={'url(#'+uid+'calm-feather)'}><path d="M101 139 Q126 125 160 140 L168 153 Q142 161 101 154Z"/><path d="M185 140 Q215 126 249 139 L250 154 Q211 161 182 153Z"/></g></mask><filter id={uid+'mouth-feather'} filterUnits="userSpaceOnUse" x="125" y="203" width="105" height="54"><feGaussianBlur stdDeviation="1.8"/></filter><mask id={uid+'pressed-mouth'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><rect x="140" y="216" width="76" height="25" rx="7" fill="white" filter={'url(#'+uid+'mouth-feather)'}/></mask><mask id={uid+'pursed-mouth'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><rect x="142" y="216" width="70" height="25" rx="8" fill="white" filter={'url(#'+uid+'mouth-feather)'}/></mask><mask id={uid+'calm-lids'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><g fill="white" filter={'url(#'+uid+'calm-feather)'}><rect x="100" y="152" width="65" height="37" rx="10"/><rect x="188" y="152" width="65" height="37" rx="10"/></g></mask><mask id={uid+'strain-features'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><path d="M104 144 Q103 130 128 129 Q170 124 219 128 Q246 130 250 148 L246 204 Q239 224 218 233 Q174 239 132 233 Q107 225 103 204Z" fill="white" filter={'url(#'+uid+'strain-soft)'}/></mask><filter id={uid+'heat-edge'} filterUnits="userSpaceOnUse" x="65" y="105" width="220" height="185"><feGaussianBlur stdDeviation="5.5"/></filter><mask id={uid+'heat-skin'} maskUnits="userSpaceOnUse" x="0" y="0" width="328" height="300"><path d="M88 156 Q91 130 112 129 Q142 126 168 127 Q207 122 239 133 Q259 143 260 175 L261 208 Q252 244 224 260 Q202 272 176 271 Q149 272 122 260 Q99 246 90 222 Q81 196 88 156Z" fill="white" filter={'url(#'+uid+'heat-edge)'}/></mask><linearGradient id={uid+'effort-heat'} data-effort-heat-gradient="true" gradientUnits="userSpaceOnUse" x1="175" y1="271" x2="175" y2="249"><stop stopColor="#ff5848"/><stop offset=".46" stopColor="#ff796d" stopOpacity=".86"/><stop offset=".78" stopColor="#ff9a8d" stopOpacity=".43"/><stop offset="1" stopColor="#ffb0a0" stopOpacity="0"/></linearGradient></defs>
 <ellipse className="jb-character-ground-shadow" ref={shadow} cx="80" cy="215" rx="34" ry="6" fill="#263b38" opacity=".24"/>
 <g ref={attach('root')}>
 {motion==='audio-fart'&&<g transform="translate(101 166)">
  <g className="jb-comedy-puff" fill="#e2ecc0" stroke="#97ab6c" strokeWidth="1.25">
   <path d="M0 0Q7 -6 12 -4C12 -15 27 -17 32 -9C48 -14 53 4 41 9C35 18 21 14 19 8Q7 9 0 0Z"/>
   <circle cx="48" cy="-17" r="3"/><circle cx="54" cy="-10" r="2"/>
  </g>
 </g>}
 {leg(true)}{leg(false)}{fixedHead&&<path d="M58 153Q80 157 102 153L104 169Q94 174 80 168Q66 174 56 169Z" fill={pants}/>}<g ref={attach('torso')}>
 {motion!=='film-host'&&<>{arm(true)}{arm(false)}</>}
 <path data-film-jacket={fixedHead?'true':undefined} d={fixedHead?'M66 117Q80 111 94 117C103 118 109 120 111 127Q112 145 106 164Q80 174 54 164Q48 145 49 127C51 120 57 118 66 117Z':'M63 118Q80 111 97 118C105 120 109 126 109 135Q109 148 106 164Q80 174 54 164Q51 148 51 135C51 126 55 120 63 118Z'} fill={cloth}/><path d="M54 150Q55 159 56 165Q80 172 104 165Q105 159 106 150" fill="none" stroke={dark} strokeWidth=".9"/>
 <path d="M66 119Q80 128 94 119Q93 131 80 134Q67 131 66 119Z" fill={dark} opacity=".85"/>
 <path d="M69 124 Q80 132 91 124" fill="none" stroke={light} strokeWidth="2.4" strokeLinecap="round"/>
 <path d="M68 145 Q80 152 92 145 L90 156 Q80 161 70 156Z" fill={light} opacity=".16"/>
 <path d="M78 135 V148 M82 135 V148" stroke={light} strokeWidth="1.5" strokeLinecap="round"/>
 <path d="M68 111Q80 115 92 111L91 124Q80 130 69 124Z" fill={skin}/>{holiday&&<g data-holiday-costume={holiday.style} pointerEvents="none">{holiday.style==='santa'||holiday.style==='elf'?<><path d="M67 119Q80 128 93 119M80 126V158M59 157H101" fill="none" stroke={holiday.trim} strokeWidth="5" strokeLinecap="round"/><path d="M57 148H103" stroke="#352d2e" strokeWidth="6"/><rect x="76" y="144" width="8" height="8" rx="1" fill="#edc56d"/></>:holiday.style==='scarf'||holiday.style==='sport'?<><path d="M66 119Q81 130 94 119L93 130Q80 137 68 128Z" fill={holiday.trim}/><path d="M87 129L97 152 88 156 80 132Z" fill={holiday.trim}/></>:holiday.style==='ribbon'||holiday.style==='sparkle'?<><path d="M67 124L80 132 93 124V139L80 132 67 139Z" fill={holiday.trim} stroke="#473444" strokeWidth="1"/>{[139,149,159].map(y=><circle key={y} cx="80" cy={y} r="2" fill={holiday.trim}/>)}</>:holiday.style==='detective'?<path d="M57 155L100 122M62 161L104 129" stroke={holiday.trim} strokeWidth="2" opacity=".8"/>:<>{[135,145,155].map(y=><path key={y} d={'M59 '+y+'L65 '+(y-3)+' 71 '+y+' 77 '+(y-3)+' 83 '+y+' 89 '+(y-3)+' 95 '+y+' 101 '+(y-3)} stroke={holiday.trim} strokeWidth="1.8" fill="none"/>)}</>}</g>}{costume==='tuxedo'&&<g className="jb-tuxedo-details" data-costume="tuxedo"><path d="M68 121 80 130 92 121 86 156H74Z" fill="#fff8eb" stroke="#c9c4b5" strokeWidth=".5"/><path d="M63 120 74 129 68 137 80 159 58 136Z" fill="#43525b" stroke="#101c27" strokeWidth=".6"/><path d="M97 120 86 129 92 137 80 159 102 136Z" fill="#43525b" stroke="#101c27" strokeWidth=".6"/><path d="M73 126 80 130 87 126 87 135 80 131 73 135Z" fill="#16232b" stroke="#101c27" strokeWidth=".6"/><circle cx="80" cy="141" r="1.2" fill="#19232b"/><circle cx="80" cy="148" r="1.2" fill="#19232b"/><circle cx="80" cy="159" r="1.5" fill="#d9b775"/><path d="M91 139H99L98 143H91Z" fill="#f7e2ad"/><path d="M57 151 69 149M91 149 103 151" stroke="#111d28" strokeWidth="1.1" strokeLinecap="round"/></g>}{badge&&<g transform="translate(92 140)"><circle r="8" fill="#f8f0cf" stroke="#5c4c32"/>{badge==='star'?<path d="M0 -6 2 -2 6 -2 3 1 4 5 0 3 -4 5 -3 1 -6 -2 -2 -2Z" fill="#ad7723"/>:<path d="M2 -5A5 5 0 1 0 4 4A5 5 0 0 1 2 -5Z" fill="#5965a4"/>}</g>}
 <g ref={attach('head')}><svg x={headX} y={-2+chinOffset} width="144.32" height="132" viewBox="0 0 328 300" overflow="visible">{fixedHead?<g clipPath={'url(#'+uid+'headclip)'} data-stable-head='true' style={{isolation:'isolate'}}><image data-base-head='neutral' href={ROOT+'faces/neutral.webp'} width='328' height='300'/>{['smile','calm','effort','surprise'].map(expression=><g key={expression} data-feature={expression} visibility="hidden" style={{transition:'none'}}>{expression==='effort'?<g mask={'url(#'+uid+'strain-features)'} data-effort-composite="continuous"><image href={ROOT+'faces/sulky.webp'} width="328" height="300" transform="translate(-4 -7)"/> </g>:expression==='surprise'?<g mask={'url(#'+uid+'effort-face)'} data-surprise-composite="continuous"><image href={ROOT+'faces/surprise.webp'} width="328" height="300"/></g>:expression==='calm'?<g data-calm-composite="continuous"><g data-pressed-mouth="true" mask={'url(#'+uid+'pressed-mouth)'}><image href={ROOT+'faces/neutral.webp'} width="328" height="300" transform="translate(0 143.64) scale(1 .37)"/></g><g data-exhale-mouth="true" opacity="0" mask={'url(#'+uid+'pursed-mouth)'}><image href={ROOT+'faces/sulky.webp'} width="328" height="300" transform="translate(0 4)"/></g><g data-summon-brow="true" opacity="0" mask={'url(#'+uid+'summon-brows)'}><image href={ROOT+'faces/sulky.webp'} width="328" height="300" transform="translate(-4 -7)"/></g><g data-calm-lids="relaxed" mask={'url(#'+uid+'calm-lids)'}><image href={ROOT+'faces/smile.webp'} width="328" height="300" transform="translate(0 341) scale(1 -1)"/></g></g>:<g mask={'url(#'+uid+'effort-face)'} data-smile-composite="continuous"><image href={ROOT+'faces/smile.webp'} width="328" height="300"/></g>}</g>)}<g data-effort-flush="true" opacity="0" pointerEvents="none" style={{mixBlendMode:'multiply'}}><rect x="75" y="108" width="200" height="174" mask={'url(#'+uid+'heat-skin)'} fill={'url(#'+uid+'effort-heat)'}/></g></g>:<image href={ROOT+'faces/'+headFace+'.webp'} width="328" height="300" clipPath={'url(#'+uid+'headclip)'}/>} {fixedHead&&<g data-breath-air="true" opacity="0" transform="translate(177 228)" pointerEvents="none" aria-hidden="true"><g data-breath-wind="true" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M0 0 Q18 4 31 2 Q45 -2 43 -9 Q41 -14 34 -10 M3 8 Q21 12 34 10 Q49 8 54 13 M9 17 Q27 22 39 18" stroke="#35445e" strokeWidth="5.8" opacity=".75"/><path d="M0 0 Q18 4 31 2 Q45 -2 43 -9 Q41 -14 34 -10 M3 8 Q21 12 34 10 Q49 8 54 13 M9 17 Q27 22 39 18" stroke="#f5fcff" strokeWidth="3.2"/></g>{['near','far'].map((k,i)=><g key={k} data-breath-cloud={k}><path d="M-18 5 Q-27 0 -22 -9 Q-18 -16 -9 -14 Q-7 -24 4 -22 Q13 -22 16 -13 Q27 -16 32 -7 Q37 3 27 8 Q24 19 12 17 Q3 24 -6 16 Q-19 18 -18 5Z" fill={i?'#eef9ff':'#ffffff'} fillOpacity=".96" stroke="#526783" strokeWidth="2.8" strokeLinejoin="round"/><path d="M-15 2 Q-15 -6 -7 -7 M3 -15 Q10 -15 12 -8" stroke="#c0e3f4" strokeWidth="2.8" strokeLinecap="round" fill="none"/></g>)}</g>}</svg>{holiday&&!hatColor&&['santa','elf'].includes(holiday.style)&&<g data-holiday-hat={holiday.style} pointerEvents="none"><path d={holiday.style==='santa'?'M35 34Q44 0 83 4Q112 5 129 32L109 22Q109 33 113 39Z':'M35 36Q49 4 94 0L124 32 117 40Z'} fill={holiday.color} stroke="#44343a" strokeWidth="1.2"/><path d="M33 34Q80 43 119 34L122 42Q80 52 31 42Z" fill={holiday.trim} stroke="#bda99b" strokeWidth="1"/><circle cx="124" cy="31" r="7" fill={holiday.trim}/></g>}{hatColor&&<g><path d="M28 39Q38 4 80 3Q122 4 132 39L126 50H34Z" fill={hatColor} stroke="#293b4b" strokeWidth="2"/><path d="M31 40Q80 54 129 40L139 48Q80 68 21 48Z" fill={hatColor} stroke="#293b4b" strokeWidth="2"/><path d="M49 20Q77 7 102 16" fill="none" stroke="#fff" opacity=".35" strokeWidth="5" strokeLinecap="round"/></g>}</g>
 {prop==='audio-mallet'&&<g data-audio-xylophone="true" transform="translate(5 167) rotate(-5)"><rect x="0" y="0" width="66" height="29" rx="4" fill="#7f503a" stroke="#49372a" strokeWidth="1.4"/>{['#ca6160','#e6aa56','#e5ca75','#8fb67c','#76aeb4','#829bc9','#ad91c5','#cf9dad'].map((color,i)=><rect key={i} x={3+i*7.5} y={3+i*.65} width="6.5" height={23-i*1.3} rx="1.7" fill={color} stroke="#fff3d2" strokeWidth=".6"/>)}</g>}
 {frontArm(true)}{frontArm(false)}
 {effect&&asset('effects',effect+'.svg',119,10,40,40)}
 </g></g></svg>;
}
const scenes:Record<string,[string,string,string,string]>={
 'rice-thief':['smile','basic','riceCake','eat'],'spot-difference':['amazed','detective','magnifier','point'],'missing-card':['shy','basic','card','hold'],'night-visitor':['surprise','detective','flashlight','sneak'],'balloon-pop':['smile','basic','balloon','hold'],'count-fish':['amazed','diver','fish','wave'],'ringtone':['neutral','basic','phone','hold'],'number-combo':['thinking','basic','number','point'],'clock':['neutral','basic','clock','point'],'watermelon-seeds':['eating','chef','watermelon','chew'],'target':['angry','sport','ball','throw'],'xylophone':['smile','basic','mallet','play'],'fart-count':['shy','basic','','shy'],'can-can':['smile','dance','','cancan'],'sprint':['angry','sport','','run'],'stepping-stones':['neutral','sport','stone','balance'],'dance-dance':['smile','dance','','disco'],'shapes':['thinking','basic','card','point'],'picture-puzzle':['thinking','basic','puzzle','hold'],'who-is-it':['thinking','detective','mask','hold']};
export function GameMascot({id,small=false,phase='MEMORIZE',seconds=0,round=0,showcase=false}:{id:string;small?:boolean;phase?:string;seconds?:number;round?:number;showcase?:boolean}){const [face,costume,prop,motion]=scenes[id]||['smile','basic','','idle'];const alternates:Record<string,string[]>={'fart-count':['shy','shock','laugh'],'night-visitor':['surprise','shy','amazed'],'target':['thinking','neutral','smile'],'sprint':['neutral','amazed','smile'],'watermelon-seeds':['eating','sulky','smile'],'can-can':['laugh','shy','cheer'],'dance-dance':['smile','laugh','cheer'],'count-fish':['amazed','surprise','smile'],'ringtone':['neutral','surprise','amazed'],'missing-card':['thinking','sad','shy']};const expressions=alternates[id]||[face,'neutral','amazed'];const current=phase==='INTRO'?'smile':phase==='REVEALED'?'cheer':phase==='ANSWERING'?(seconds<=3?'surprise':'thinking'):expressions[Math.floor(Math.max(0,seconds)/4+round)%expressions.length];return small?<Portrait face={face}/>:<Character holiday={holidayProfile(id)} face={showcase?face:current} costume={costume} prop={prop} motion={showcase?motion:phase==='INTRO'?'present':phase==='REVEALED'?'celebrate':phase==='ANSWERING'?'hold':motion} once={phase==='INTRO'&&!showcase} smoothTransitions={phase==='INTRO'&&!showcase} effect={phase==='REVEALED'?'star':''}/>;}
export function Mascot({face='smile',motion='idle',prop='',costume='basic'}:{face?:string;motion?:string;prop?:string;costume?:string}){return <span className="jb-inline"><Portrait face={face}/></span>;}
export function CharacterLab({close}:{close:()=>void}){
 const [face,setFace]=useState<string>('smile'),[motion,setMotion]=useState('wave'),[costume,setCostume]=useState('basic'),[prop,setProp]=useState(''),[effect,setEffect]=useState(''),[hand,setHand]=useState('relaxed'),[speed,setSpeed]=useState(1),[direction,setDirection]=useState(1);
 const select=(label:string,value:string,values:readonly string[],change:(v:string)=>void)=><label>{label}<select value={value} onChange={e=>change(e.target.value)}>{values.map(v=><option key={v} value={v}>{v||'없음'}</option>)}</select></label>;
 return <div className="jb-lab-backdrop"><section className="jb-lab" role="dialog" aria-modal="true" aria-label="캐릭터 테스트룸"><header><h2>캐릭터 테스트룸</h2><button className="secondary" onClick={close}>닫기</button></header><div className="jb-lab-content"><div className="jb-lab-preview"><Character face={face} motion={motion} costume={costume} prop={prop} effect={effect} hand={hand} speed={speed} direction={direction}/><div className="jb-lab-face"><Portrait face={face}/><small>원본 표정</small></div></div><div className="jb-lab-controls">{select('표정',face,FACES,setFace)}{select('동작',motion,MOTIONS,setMotion)}{select('의상',costume,COSTUMES,setCostume)}{select('소품',prop,PROPS,setProp)}{select('효과',effect,EFFECTS,setEffect)}{select('손',hand,['relaxed','clap','fist','grip','hold','open','peace','pinch','point','stop','thumb','wave'],setHand)}<label>속도 {speed.toFixed(1)}배<input type="range" min=".5" max="2" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label><button className="secondary" onClick={()=>setDirection(d=>-d)}>좌우 반전</button></div></div></section></div>;
}
