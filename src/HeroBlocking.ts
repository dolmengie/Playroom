// All screen-space blocking is derived from one 24-second soundtrack clock.
// Anchor the shoes in wide shots and the face in portrait shots; interpolate the camera,
// rather than jumping the actor between unrelated positions.
export type Shot='arrival'|'portrait'|'summon'|'orbit'|'impact'|'title';
export const EDIT_RATE=4/3;
export const GAME_ART=[0,1,2,4,5] as const;
export const GAME_COUNT=GAME_ART.length;
export const GAME_STARTS=[6.8,7.75,8.7,9.65,10.6] as const;
export const TITLE_PRE=19.2,TITLE_HIT=20.2;
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const shotAt=(t:number):Shot=>t<4?'arrival':t<7?'portrait':t<12?'summon':t<16.5?'orbit':t<20.2?'impact':'title';
type Key=[number,number,number,number,number,number,number];
// t, horizontal anchor, actor height / short side, head center / viewport H, arena zoom, horizontal parallax / short side, roll.
// A camera moves toward a planted host, rather than simulating forward movement with cycling legs.
const keys:Key[]=[
 [0,.50,.74,.43,1.03,.025,0],[1.0,.50,.74,.43,1.08,.018,0],
 [2.2,.50,.74,.43,1.18,0,0],[3.8,.50,.74,.43,1.27,0,0],
 [4.65,.50,1.43,.40,1.55,-.035,-2],[5.3,.50,1.43,.40,1.58,-.025,-2],
 [6.7,.50,.71,.49,1.18,0,0],[9.5,.50,.71,.49,1.18,0,0],
 [11.8,.50,.72,.49,1.19,0,0],[13.25,.47,.74,.49,1.25,.075,2.5],
 [14.6,.50,.75,.49,1.26,0,0],[16.4,.53,.72,.49,1.22,-.075,-2.5],
 [17.55,.50,.77,.49,1.28,0,0],[19.4,.50,.68,.49,1.12,0,0],
 [20.2,.50,.65,.49,1.10,0,0],[24,.50,.65,.49,1.10,0,0]];
// Each beat has an actual screen event, not only an animation duration.
export const STORY_BEATS=[
 [0,'gate'],[1.15,'reveal'],[2.65,'greeting'],[4,'portrait'],[5.35,'challenge'],
 [6.8,'game-one'],[7.75,'game-two'],[8.7,'game-three'],[9.65,'game-four'],[10.6,'game-five'],
 [12,'orbit'],[14.2,'surge'],[16.5,'gather'],[19.2,'host-title'],[20.2,'title'],[22.05,'finale']
] as const;
export function beatAt(t:number){let beat:string=STORY_BEATS[0][1];for(const [at,name] of STORY_BEATS){if(t<at)break;beat=name;}return beat;}
export function titleAt(t:number){
 const lead=ease((t-TITLE_PRE)/.28),age=t-TITLE_HIT;
 const main=ease(age/.13),scale=age<0?1.24:age<.24?mix(1.24,.97,ease(age/.24)):mix(.97,1,ease((age-.24)/.29));
 return {lead,main,scale,hit:Math.exp(-Math.pow(age/.17,2))};
}
export function cameraAt(t:number,W:number,H:number){
 const U=Math.min(W,H),idx=keys.findIndex(k=>k[0]>=t),b=keys[idx<0?keys.length-1:idx],a=keys[Math.max(0,(idx<0?keys.length-1:idx)-1)];
 const q=ease((t-a[0])/Math.max(.001,b[0]-a[0]));
 const get=(i:1|2|3|4|5|6)=>mix(a[i],b[i],q);
 // The face is at about 35% of the character SVG. Keep its screen center stable through the push-in.
 const height=get(2)*U,x=get(1)*W,headY=get(3)*H,centerY=headY+.15*height;
 return {x,headY,centerY,height,bg:get(4),pan:get(5)*U,roll:get(6),footY:headY+.55*height};
}
// Acting follows narrative intent rather than holding a permanent grin.
export function hostFaceAt(t:number){
 return t<2.65?'neutral':t<4?'smile':t<18.85?'neutral':'smile';
}
// A host presents the games, then gives one deliberate cue to assemble them.
// There is no magic coming from the host's hands.
export function gestureAt(t:number){
 const beat=(start:number,up:number,hold:number,down:number)=>ease((t-start)/up)*(1-ease((t-hold)/down));
 const greet=beat(2.65,.32,3.3,.4);
 const presentL=Math.max(beat(6.55,.3,7.15,.36),beat(8.45,.3,9.05,.36));
 const presentR=Math.max(beat(7.5,.3,8.1,.36),beat(9.4,.3,10,.36));
 const lift=beat(11.45,.65,13.5,.72);
 const finish=beat(17.0,.48,17.85,.64);
 return {greet,presentL,presentR,lift,finish};
}
export function conductorAt(t:number){
 const g=gestureAt(t);
 return {lift:g.lift,walk:0,sweep:0};
}
export function filmPoseAt(t:number){
 const g=gestureAt(t),cue=conductorAt(t),follow=gestureAt(t-.12);
 // Lead with the shoulder and chest; elbow follows 90ms later in real time.
 const left=Math.max(g.greet,g.presentL,g.lift,g.finish),right=Math.max(g.presentR,g.lift,g.finish);
 const lean=4.5*(g.presentR-g.presentL)-3*g.greet;
 return {...cue,w:0,y:0,lean,head:-lean*.65+2*g.greet-2*g.lift+2*g.finish,
 shoulderL:9+55*g.greet+77*g.presentL+119*g.lift+56*g.finish,
 shoulderR:-9-77*g.presentR-119*g.lift-56*g.finish,
 elbowL:-9+29*follow.greet+14*follow.presentL+35*follow.lift+26*follow.finish,
 elbowR:9-14*follow.presentR-35*follow.lift-26*follow.finish,reach:1,
 shoulderXL:54-2.5*left,shoulderXR:106+2.5*right,shoulderYL:132-4*left,shoulderYR:132-4*right,upper:22,lower:19};
}
// The exact same joint chain drives the renderer and the screen-space test.
export function armJointsAt(t:number,side:number){
 const p=filmPoseAt(t),a=(side===-1?p.shoulderL:p.shoulderR)*Math.PI/180,b=(side===-1?p.elbowL:p.elbowR)*Math.PI/180;
 const sx=side===-1?p.shoulderXL:p.shoulderXR,sy=side===-1?p.shoulderYL:p.shoulderYR;
 const ex=sx-p.upper*Math.sin(a),ey=sy+p.upper*Math.cos(a);
 const wx=ex-p.lower*Math.sin(a+b),wy=ey+p.lower*Math.cos(a+b);
 return {sx,sy,ex,ey,wx,wy,a:a*180/Math.PI,b:b*180/Math.PI};
}
export function palmsAt(t:number,W:number,H:number){
 const c=cameraAt(t,W,H),p=filmPoseAt(t),k=c.height/249,rot=c.roll*.35*Math.PI/180,tilt=p.lean*Math.PI/180;
 const arm=(side:number)=>{
  const j=armJointsAt(t,side),angle=(j.a+j.b)*Math.PI/180;
  const x=j.wx-9*Math.sin(angle),y=j.wy+9*Math.cos(angle);
  const tx=80+(x-80)*Math.cos(tilt)-(y-164)*Math.sin(tilt),ty=164+(x-80)*Math.sin(tilt)+(y-164)*Math.cos(tilt);
  const dx=(tx-80)*k,dy=(ty-100.5)*k;
  return {x:c.x+dx*Math.cos(rot)-dy*Math.sin(rot),y:c.centerY+dx*Math.sin(rot)+dy*Math.cos(rot)};
 };return [arm(-1),arm(1)] as const;
}
export function crownAt(t:number,W:number,H:number){
 const U=Math.min(W,H),c=cameraAt(t,W,H),palms=palmsAt(t,W,H);
 // The orbit is a stage graphic, not attached to the moving hands.
 const y=Math.max(U*.19,c.headY-U*.33);
 const surge=ease((t-14.2)/.65)*(1-ease((t-15.65)/.75));
 const radius=Math.min(W*(.34+.02*surge),U*(1.02+.08*surge),Math.min(c.x,W-c.x)-U*.15);
 return {x:c.x,y,radius,ry:U*.072,palms,coreX:W*.5,coreY:Math.max(U*.18,c.headY-U*.29)};
}
// Five persistent game worlds enter from distinct edges, fill the frame, and only
// converge after the last one has had a full second of screen time.
// Pose-to-pose timing: anticipate, accelerate, impact, then settle into persistent motion.
export function gameCueAt(t:number,i:number){
 const age=t-GAME_STARTS[i],reveal=ease(age/.42),hit=Math.exp(-Math.pow((age-.49)/.15,2)),focus=ease(age/.28)*(1-ease((age-.72)/.4));
 return {reveal,hit,focus,phase:age<0?'waiting':age<.32?'anticipation':age<.56?'strike':age<.85?'settle':'live'};
}
export function propAt(t:number,i:number,W:number,H:number){
 const U=Math.min(W,H),wide=W/H>1.2,c=cameraAt(t,W,H),crown=crownAt(t,W,H);
 const start=GAME_STARTS[i],cue=gameCueAt(t,i),born=ease((t-start)/.72),orbit=ease((t-12)/1.4),flight=ease((t-17.1-i*.09)/1.85);
 if(born===0)return {x:c.x,y:c.headY,size:0,born,flight,z:0,opacity:0,roll:0};
 const spots=wide?[[.15,.24],[.85,.24],[.13,.72],[.87,.72],[.5,.135]]:[[.22,.22],[.78,.22],[.22,.69],[.78,.69],[.5,.105]];
 const edges=[[.04,.06],[.96,.06],[.035,.88],[.965,.88],[.5,.035]];
 const [sx,sy]=spots[i],[ex,ey]=edges[i],phase=t*1.75+i*1.47;
 const side=i%2===0?-1:1;
 const size0=U*(wide?(i===4?.215:.255):.205),pulse=1+.035*Math.sin(phase);
 // Intro position is clamped by the growing object radius; no clipped labels.
 const size=size0*born*pulse*(1+.075*cue.hit)*(1-.23*orbit)*(1-.82*ease((flight-.42)/.58));
 const bx=mix(ex*W,sx*W+Math.sin(phase)*U*.027,born),by=mix(ey*H,sy*H+Math.cos(phase)*U*.025,born);
 const theta=i*Math.PI*2/GAME_COUNT+(t-12)*1.08+ease((t-14.2)/2.3)*1.45+(t>=16.5?Math.pow(t-16.5,2)*.18:0),z=Math.sin(theta);
 const rx=crown.radius;
 // An overhead arc with a higher back half avoids the host and keeps five objects distinct.
 const orbitX=crown.x+Math.cos(theta)*rx,orbitY=crown.y+z*crown.ry;
 const pad=size*.5+U*.018;
 const x=Math.max(pad,Math.min(W-pad,mix(mix(bx,orbitX,orbit),crown.coreX,flight)));
 const y=Math.max(pad,Math.min(H-pad,mix(mix(by,orbitY,orbit),crown.coreY,flight)));
 return {x,y,size,born,flight,z,opacity:born*(1-ease((flight-.85)/.15)),roll:side*5*Math.sin(phase)*(1-orbit)+Math.cos(theta)*13*orbit};
}
