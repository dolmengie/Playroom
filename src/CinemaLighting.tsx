import {useEffect,useRef} from 'react';
import type {RefObject} from 'react';
import {orbitCue,openingClock,PRELUDE_SECONDS} from './IntroChoreography';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const x=clamp(n);return x*x*(3-2*x);};
const rand=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
export function CinemaLighting({stage}:{stage:RefObject<HTMLElement|null>}){
 const ref=useRef<HTMLCanvasElement>(null),orbitRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const canvas=ref.current,orbit=orbitRef.current,el=stage.current;if(!canvas||!orbit||!el)return;const ctx=canvas.getContext('2d',{alpha:true}),front=orbit.getContext('2d',{alpha:true});if(!ctx||!front)return;
 let w=1,h=1,dpr=1,frame=0,origin=openingClock(el),disposed=false,audioEnergy:number[]=[];
 void fetch('/audio/bgm/intro-cues.json').then(r=>r.ok?r.json():null).then(v=>{if(!disposed&&Array.isArray(v?.energy))audioEnergy=v.energy;}).catch(()=>{});
 const resize=()=>{const r=el.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1250000/(w*h)));canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);orbit.width=canvas.width;orbit.height=canvas.height;};
 resize();const ro=new ResizeObserver(resize);ro.observe(el);
 const particles=Array.from({length:72},(_,i)=>({x:rand(i+1)*2-1,y:rand(i+173)*2-1,z:rand(i+397)*1.7+.15,r:rand(i+562)*1.6+.5,phase:rand(i+827)*Math.PI*2}));
 const bursts=Array.from({length:78},(_,i)=>({a:i*2.399963,vel:.18+rand(i+71)*.85,depth:rand(i+17)*.65+.35,size:rand(i+99)*2.5+.6}));
 const glow=(x:number,y:number,r:number,color:string,a:number)=>{if(a<=.002||r<=0)return;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,247,213,'+a+')');g.addColorStop(.13,color+Math.min(1,a*.8)+')');g.addColorStop(.4,color+(a*.18)+')');g.addColorStop(1,color+'0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);};
 const draw=(now:number)=>{
  const actual=(now-origin)/1000;if(actual>10.4)return;const sec=actual<4.25?actual:actual<6.25?4.25:actual-2;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);front.setTransform(dpr,0,0,dpr,0,0);front.clearRect(0,0,w,h);
  const u=Math.min(w,h),cx=w/2,cy=h*.43;
  const amplitude=audioEnergy[Math.min(audioEnergy.length-1,Math.max(0,Math.floor((actual+PRELUDE_SECONDS)*20)))]??.4;const pulse=1+.38*amplitude;
  const cs=getComputedStyle(el),ix=parseFloat(cs.getPropertyValue('--impact-x'))||cx,iy=parseFloat(cs.getPropertyValue('--impact-y'))||cy;
  const arrival=smooth(sec/.45),host=arrival*(1-smooth((sec-4.7)/.9)),flight=smooth((sec-4.4)/.65)*(1-smooth((sec-5.65)/.6)),impact=Math.max(0,sec-5.56),energy=sec<5.56?0:Math.exp(-impact*3.25)*smooth(impact/.09);
  ctx.globalCompositeOperation='screen';
  // Light cones with multiple nested penumbras; beams originate at their visible lamps.
  for(let j=0;j<4;j++){const lx=w*(.12+j*.253),ly=h*.035,tx=cx+Math.sin(actual*.92+j*1.8)*w*.27,ty=h*.72,dx=tx-lx,dy=ty-ly,len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);ctx.save();ctx.translate(lx,ly);ctx.rotate(ang-Math.PI/2);
   const g=ctx.createLinearGradient(0,0,0,len);g.addColorStop(0,'rgba(255,231,170,'+(.69*host*pulse)+')');g.addColorStop(.45,'rgba(255,214,133,'+(.30*host)+')');g.addColorStop(1,'rgba(255,214,133,0)');ctx.fillStyle=g;
   for(let k=0;k<5;k++){const width=u*(.075+k*.026);ctx.globalAlpha=(5-k)/12;ctx.beginPath();ctx.moveTo(-2,0);ctx.quadraticCurveTo(-width*.44,len*.48,-width,len);ctx.lineTo(width,len);ctx.quadraticCurveTo(width*.44,len*.48,2,0);ctx.closePath();ctx.fill();}
   ctx.restore();ctx.globalAlpha=1;glow(lx,ly,u*.065,'rgba(255,193,103,',1*host);
  }
  // Localized backlights and firework starbursts, behind the host and below all text.
  glow(cx,cy-u*.10,u*.60,'rgba(255,200,105,',Math.min(.8,.66*host*pulse));
  glow(cx-u*.27,cy-u*.06,u*.36,'rgba(72,177,242,',.32*host);
  glow(cx+u*.27,cy-u*.02,u*.34,'rgba(255,142,80,',.30*host);
  const cues=[{t:.84,x:-.32,y:-.29,c:'255,217,122'},{t:1.42,x:.32,y:-.23,c:'140,226,255'},{t:2.26,x:-.37,y:-.12,c:'255,245,218'},{t:3.75,x:.35,y:-.32,c:'255,181,106'},{t:4.26,x:-.31,y:-.31,c:'255,219,117'},{t:5.16,x:.34,y:-.23,c:'174,218,255'},{t:6.1,x:-.29,y:-.28,c:'255,244,202'},{t:7.62,x:.27,y:-.25,c:'255,220,132'},{t:8.85,x:-.40,y:-.34,c:'255,208,95'},{t:8.90,x:.40,y:-.34,c:'150,228,255'},{t:9.15,x:0,y:-.39,c:'255,248,211'},{t:9.48,x:-.31,y:.20,c:'255,190,104'},{t:9.65,x:.34,y:.16,c:'174,221,255'}];
  for(let k=0;k<cues.length;k++){const q=cues[k],dt=actual-q.t;if(dt<0||dt>1.45)continue;const x=Math.max(u*.11,Math.min(w-u*.11,cx+q.x*u)),y=Math.max(u*.10,cy+q.y*u),fade=Math.pow(1-dt/1.45,1.25),rise=smooth(dt/.085);
   glow(x,y,u*(.15+dt*.12),'rgba('+q.c+',',.70*fade*rise);
   for(let j=0;j<(q.t>8.8?64:40);j++){const angle=j*2.399963+k*.41,rad=u*(.13+rand(j+k*31)*(q.t>8.8?.39:.27))*(1-Math.exp(-dt*3.0)),px=x+Math.cos(angle)*rad,py=y+Math.sin(angle)*rad*.82+u*dt*dt*.018,tail=u*.055*fade*(.4+rand(j+81));const alpha=fade*rise*(.60+.40*rand(j+47));ctx.lineWidth=Math.max(.8,u*.0032*(1-dt*.35));ctx.strokeStyle='rgba('+q.c+','+alpha+')';ctx.beginPath();ctx.moveTo(px-Math.cos(angle)*tail,py-Math.sin(angle)*tail*.82);ctx.lineTo(px,py);ctx.stroke();
    const size=u*(.004+rand(j+k*53)*.008)*fade;ctx.fillStyle='rgba(255,251,225,'+alpha+')';ctx.beginPath();for(let m=0;m<8;m++){const a=m*Math.PI/4,r=m%2?size*.25:size;const sx=px+Math.cos(a)*r,sy=py+Math.sin(a)*r;if(m===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);}ctx.closePath();ctx.fill();
   }
  }
  // Camera push through metallic curved ribbons. Perspective projection gives genuine relative depth.
  for(let k=0;k<6;k++){const alpha=flight*(1-k*.1);if(alpha<=0)continue;const z=.55+k*.22-(sec-4.4)*.18,rr=u*(.26+k*.09)/Math.max(.35,z),a=sec*1.22+k*.74;ctx.save();ctx.translate(cx,cy);ctx.rotate(a*.37);ctx.scale(1,.38+.055*k);const grad=ctx.createLinearGradient(-rr,-rr,rr,rr);grad.addColorStop(0,'rgba(255,185,77,0)');grad.addColorStop(.35,'rgba(255,213,135,'+(.56*alpha)+')');grad.addColorStop(.52,'rgba(255,249,215,'+(.88*alpha)+')');grad.addColorStop(.7,'rgba(176,101,34,'+(.35*alpha)+')');grad.addColorStop(1,'rgba(255,185,77,0)');ctx.strokeStyle=grad;ctx.lineWidth=2+k*.9;ctx.beginPath();ctx.arc(0,0,rr,a,a+Math.PI*1.35);ctx.stroke();ctx.restore();}
  // Depth-of-field dust, subtly parallaxed by the camera push.
  for(const p of particles){const z=Math.max(.3,p.z+1-flight*.35),x=cx+p.x*w*.64/z+Math.sin(sec*.34+p.phase)*9,y=cy+p.y*h*.68/z+Math.cos(sec*.28+p.phase)*11,op=(.12+.17*(.5+.5*Math.sin(sec*.85+p.phase)))*arrival*(1-.6*smooth((sec-7.2)/.6));ctx.fillStyle='rgba(255,221,161,'+op+')';ctx.beginPath();ctx.arc(x,y,Math.max(.6,p.r/z),0,Math.PI*2);ctx.fill();}

  // Retain the earlier opening; insert only the recognizable brain-game orbit.
  // Distinct silhouettes rather than identical medallions, with a stable, legible front view.
  const cue=orbitCue(actual),game=cue.lift;
  if(game>.005&&el.dataset.orbitRenderer!=='webgl'){
   const ctx=front,spread=.82+.18*smooth((actual-4.15)/.55),rx=Math.min(w*.37,u*.48)*spread,ry=Math.min(h*.20,u*.29)*spread,oy=cy-u*.12;
   const colors=['#fff2dc','#69c9ff','#ffe09a','#ff586d','#e6faff'];
   const pieces=Array.from({length:5},(_,i)=>{const a=cue.angle+i*Math.PI*2/5,z=Math.sin(a);return {i,z,x:cx+Math.cos(a)*rx,y:oy+Math.sin(a)*ry,r:Math.min(u*.111,w*.11)*(1+.09*z),a};}).sort((a,b)=>a.z-b.z);
   for(const q of pieces){const {i,r}=q;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.cos(q.a)*.09);ctx.globalAlpha=game;ctx.shadowBlur=u*.012;ctx.shadowColor=colors[i]+'b0';ctx.strokeStyle='#fff3dd';ctx.lineWidth=Math.max(1,r*.045);
    if(i===0){ // Two unmistakable playing cards with red ace and heart.
     ctx.save();ctx.rotate(-.20);ctx.fillStyle='#bf3c43';ctx.beginPath();ctx.roundRect(-r*.68,-r*.94,r*1.23,r*1.74,r*.12);ctx.fill();ctx.stroke();ctx.restore();ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.roundRect(-r*.48,-r*.87,r*1.20,r*1.74,r*.12);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#b91839';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+r*.43+'px serif';ctx.fillText('A',-r*.22,-r*.59);ctx.font='900 '+r*.98+'px sans-serif';ctx.fillText('♥',r*.12,r*.06);
    }else if(i===1){ // Blue number block with a beveled top edge.
     const g=ctx.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#69ddff');g.addColorStop(.4,'#267cdb');g.addColorStop(1,'#0a3486');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-r*.78,-r*.78,r*1.56,r*1.56,r*.18);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.font='900 '+r*1.42+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fffbe2';ctx.fillText('7',0,r*.04);
    }else if(i===2){ // Alarm clock: cream dial, blue housing, bells and feet.
     ctx.fillStyle='#efb649';for(const sign of [-1,1]){ctx.beginPath();ctx.ellipse(sign*r*.55,-r*.69,r*.27,r*.16,sign*.35,0,Math.PI*2);ctx.fill();ctx.fillRect(sign*r*.48-r*.08,r*.69,r*.16,r*.20);}ctx.fillStyle='#1c5f93';ctx.beginPath();ctx.arc(0,0,r*.76,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#fff5dd';ctx.beginPath();ctx.arc(0,0,r*.62,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#26394d';ctx.lineWidth=r*.05;for(let j=0;j<12;j++){const a=j*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.sin(a)*r*.47,Math.cos(a)*r*.47);ctx.lineTo(Math.sin(a)*r*.57,Math.cos(a)*r*.57);ctx.stroke();}ctx.lineWidth=r*.09;ctx.beginPath();ctx.moveTo(0,-r*.36);ctx.lineTo(0,0);ctx.lineTo(r*.32,r*.10);ctx.stroke();
    }else if(i===3){ // Free-standing red balloon, knot and dangling string.
     const g=ctx.createRadialGradient(-r*.31,-r*.49,0,0,-r*.20,r*1.05);g.addColorStop(0,'#fff5ec');g.addColorStop(.18,'#ff8c96');g.addColorStop(.47,'#fb3d56');g.addColorStop(1,'#8e1634');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-r*.24,r*.67,r*.86,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f84760';ctx.beginPath();ctx.moveTo(0,r*.58);ctx.lineTo(-r*.11,r*.74);ctx.lineTo(r*.11,r*.74);ctx.closePath();ctx.fill();ctx.strokeStyle='#fff0cb';ctx.lineWidth=r*.034;ctx.beginPath();ctx.moveTo(0,r*.74);ctx.bezierCurveTo(r*.4,r*.98,-r*.35,r*1.02,r*.11,r*1.27);ctx.stroke();
    }else{ // Red-and-white target with a diagonal dart.
     ctx.shadowBlur=u*.012;for(let j=0;j<5;j++){ctx.fillStyle=j%2?'#e93545':'#fff4e1';ctx.beginPath();ctx.arc(0,0,r*(.82-j*.15),0,Math.PI*2);ctx.fill();}ctx.shadowBlur=0;ctx.strokeStyle='#103c66';ctx.lineWidth=r*.105;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*.75,-r*.75);ctx.stroke();ctx.fillStyle='#2ea9ea';ctx.beginPath();ctx.moveTo(r*.46,-r*.51);ctx.lineTo(r*.53,-r*.94);ctx.lineTo(r*.82,-r*.79);ctx.lineTo(r*.97,-r*.53);ctx.closePath();ctx.fill();}
    ctx.restore();
   }ctx.globalAlpha=1;
  }
  if(sec>=5.56&&impact<2.3){glow(ix,iy,u*(.22+impact*.75),'rgba(255,190,82,',Math.min(.9,energy*1.28));glow(ix,iy,u*.17,'rgba(255,232,168,',energy);for(const b of bursts){const distance=u*b.vel*(1-Math.exp(-impact*2.4)),x=ix+Math.cos(b.a)*distance,y=iy+Math.sin(b.a)*distance*b.depth+impact*impact*u*.035,alpha=Math.max(0,(1-impact/1.55))*smooth(impact/.055),tail=u*.022*b.vel*alpha;if(alpha<.01)continue;ctx.strokeStyle='rgba(255,199,94,'+alpha*.72+')';ctx.lineWidth=b.size;ctx.beginPath();ctx.moveTo(x-Math.cos(b.a)*tail,y-Math.sin(b.a)*tail);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='rgba(255,245,204,'+alpha+')';ctx.beginPath();ctx.arc(x,y,b.size*.7,0,Math.PI*2);ctx.fill();}
   const a=Math.max(0,1-impact/1.2)*smooth(impact/.06);const flare=ctx.createLinearGradient(0,0,w,0);flare.addColorStop(0,'rgba(255,211,134,0)');flare.addColorStop(clamp(ix/w),'rgba(255,247,214,'+a*.82+')');flare.addColorStop(1,'rgba(255,211,134,0)');ctx.fillStyle=flare;ctx.fillRect(0,iy-1,w,2);glow(ix+(cx-ix)*1.9,iy+(h*.5-iy)*1.9,u*.11,'rgba(170,232,218,',a*.2);
  }
  const land=actual-8.85;if(land>0&&land<1.5){const a=Math.sin(Math.PI*clamp(land/1.5));glow(ix,iy,u*(.35+land*.46),'rgba(255,204,117,',a*.68);ctx.save();ctx.translate(ix,iy);ctx.scale(1,.52);const rad=u*(.09+land*.70);ctx.lineWidth=Math.max(1,u*.009*(1-land/1.5));ctx.strokeStyle='rgba(255,236,175,'+(.85*(1-land/1.5))+')';ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.stroke();ctx.restore();}
  ctx.globalCompositeOperation='source-over';frame=requestAnimationFrame(draw);
 };
 frame=requestAnimationFrame(draw);return()=>{disposed=true;cancelAnimationFrame(frame);ro.disconnect();};
 },[stage]);
 return <><canvas ref={ref} className="cinema-light-canvas" aria-hidden="true"/><canvas ref={orbitRef} className="cinema-orbit-foreground" aria-hidden="true"/></>;
}
