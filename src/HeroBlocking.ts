// All screen-space blocking is derived from one 24-second soundtrack clock.
// Anchor the shoes in wide shots and the face in portrait shots; interpolate the camera,
// rather than jumping the actor between unrelated positions.
export type Shot='arrival'|'portrait'|'summon'|'orbit'|'impact'|'title';
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const shotAt=(t:number):Shot=>t<4?'arrival':t<7?'portrait':t<12?'summon':t<16.5?'orbit':t<20.2?'impact':'title';
type Key=[number,number,number,number,number,number,number];
// t, horizontal anchor, actor height / short side, head center / viewport H, arena zoom, horizontal parallax / short side, roll.
// A camera moves toward a planted host, rather than simulating forward movement with cycling legs.
const keys:Key[]=[
 [0,.50,.54,.46,1.02,.025,0],[1.0,.50,.57,.46,1.07,.018,0],
 [2.2,.50,.70,.43,1.22,0,0],[3.8,.50,.80,.40,1.30,0,0],
 [4.65,.50,1.72,.40,1.64,-.035,-2],[5.55,.50,1.78,.40,1.69,-.025,-2],
 [7.45,.50,.72,.49,1.18,0,0],[9.5,.50,.72,.49,1.18,0,0],
 [11.8,.50,.72,.49,1.19,0,0],[13.25,.47,.74,.49,1.25,.075,2.5],
 [14.6,.50,.75,.49,1.26,0,0],[16.4,.53,.72,.49,1.22,-.075,-2.5],
 [17.55,.50,.77,.49,1.28,0,0],[19.4,.50,.68,.49,1.12,0,0],
 [20.2,.50,.65,.49,1.10,0,0],[24,.50,.65,.49,1.10,0,0]];
// Each beat has an actual screen event, not only an animation duration.
export const STORY_BEATS=[
 [0,'gate'],[1.15,'reveal'],[2.65,'greeting'],[4,'portrait'],[5.35,'challenge'],
 [7.65,'games-one'],[9.0,'games-two'],[10.35,'games-three'],
 [12,'orbit'],[14.2,'surge'],[16.5,'gather'],[19.0,'release'],[20.2,'title'],[22.05,'finale']
] as const;
export function beatAt(t:number){let beat:string=STORY_BEATS[0][1];for(const [at,name] of STORY_BEATS){if(t<at)break;beat=name;}return beat;}
export function comicAt(t:number){
 const index=t>=10.35?2:t>=9?1:t>=7.65?0:-1;
 const at=index===0?7.65:index===1?9:10.35;
 const age=t-at;
 return {index:index>=0&&age<1.28?index:-1,age,opacity:index>=0?ease(age/.18)*(1-ease((age-1.05)/.23)):0};
}
export function cameraAt(t:number,W:number,H:number){
 const U=Math.min(W,H),idx=keys.findIndex(k=>k[0]>=t),b=keys[idx<0?keys.length-1:idx],a=keys[Math.max(0,(idx<0?keys.length-1:idx)-1)];
 const q=ease((t-a[0])/Math.max(.001,b[0]-a[0]));
 const get=(i:1|2|3|4|5|6)=>mix(a[i],b[i],q);
 // The face is at about 35% of the character SVG. Keep its screen center stable through the push-in.
 const height=get(2)*U,x=get(1)*W,headY=get(3)*H,centerY=headY+.15*height;
 return {x,headY,centerY,height,bg:get(4),pan:get(5)*U,roll:get(6),footY:headY+.55*height};
}
export function conductorAt(t:number){
 const lift=ease((t-6.4)/1.2)*(1-ease((t-19.3)/.9));
 const walk=0; // planted shoes throughout the entrance
 const sweep=(Math.sin((t-11.7)*2.2)*.65+Math.sin((t-14.2)*3.3)*.35)*ease((t-11.7)/1.2)*(1-ease((t-17)/1.1));
 return {lift,walk,sweep};
}
// Shared rig angles used by the actor and the palm projection.
export function filmPoseAt(t:number){
 const cue=conductorAt(t),w=0,lift=cue.lift;
 const greet=ease((t-2.6)/.36)*(1-ease((t-3.65)/.35)),invite=ease((t-5.35)/.35)*(1-ease((t-6.35)/.40));
 const nod=Math.sin(Math.PI*clamp((t-4.1)/.85)), gather=ease((t-16.5)/2.3)*(1-ease((t-19.3)/.6));
 return {...cue,w,y:0,lean:0,head:3*nod-2*lift-3*invite,
 shoulderL:21+greet*(76+5*Math.sin(t*14))+invite*52+lift*(124+6*cue.sweep+6*gather),
 shoulderR:-21-invite*36+lift*(-124+6*cue.sweep-6*gather),
 elbowL:6+greet*(15+8*Math.sin(t*14))+invite*25+12*lift-5*gather,
 elbowR:-6-invite*12-12*lift+5*gather,reach:1+.33*lift};
}
export function palmsAt(t:number,W:number,H:number){
 const c=cameraAt(t,W,H),p=filmPoseAt(t),k=c.height/249,rot=c.roll*.35*Math.PI/180;
 const arm=(side:number)=>{
  const a=(side===-1?p.shoulderL:p.shoulderR)*Math.PI/180,b=(side===-1?p.elbowL:p.elbowR)*Math.PI/180;
  const x=(side===-1?65:95)-19*p.reach*Math.sin(a)-(17*p.reach+9)*Math.sin(a+b);
  const y=135+19*p.reach*Math.cos(a)+(17*p.reach+9)*Math.cos(a+b)+p.y;
  const dx=(x-80)*k,dy=(y-100.5)*k;
  return {x:c.x+dx*Math.cos(rot)-dy*Math.sin(rot),y:c.centerY+dx*Math.sin(rot)+dy*Math.cos(rot)};
 };return [arm(-1),arm(1)] as const;
}
export function crownAt(t:number,W:number,H:number){
 const U=Math.min(W,H),c=cameraAt(t,W,H),palms=palmsAt(t,W,H),handY=(palms[0].y+palms[1].y)/2;
 const y=Math.max(U*.19,Math.min(c.headY-U*.27,handY-U*.24));
 const surge=ease((t-14.2)/.65)*(1-ease((t-15.65)/.75));
 const radius=Math.min(W*(.30+.025*surge),U*(.95+.09*surge),Math.min(c.x,W-c.x)-U*.15);
 return {x:c.x,y,radius,ry:U*.072,palms,coreX:W*.5,coreY:Math.max(U*.18,c.headY-U*.29)};
}
export function propAt(t:number,i:number,W:number,H:number){
 const U=Math.min(W,H),wide=W/H>1.2,c=cameraAt(t,W,H),crown=crownAt(t,W,H);
 const born=ease((t-7.65-i*.54)/.95),orbit=ease((t-10.7)/1.8),flight=ease((t-17.5-i*.13)/2.45);
 if(born===0)return {x:c.x,y:c.headY,size:0,born,flight,z:0,opacity:0,roll:0};
 const side=i%2===0?-1:1,row=Math.floor(i/2),palm=crown.palms[i%2];
 const slotX=c.x+side*crown.radius*(.86+row*.065),slotY=c.headY-U*(.075+row*.112);
 const theta=i*Math.PI/3+(t-11.8)*.95+ease((t-14.2)/2.3)*1.35+(t>=16.5?Math.pow(t-16.5,2)*.16:0),z=Math.sin(theta);
 const orbitX=crown.x+Math.cos(theta)*crown.radius,orbitY=crown.y+z*crown.ry;
 const x0=mix(mix(palm.x,slotX,born),orbitX,orbit),y0=mix(mix(palm.y,slotY,born),orbitY,orbit);
 const x=mix(x0,crown.coreX,flight),y=mix(y0,crown.coreY,flight);
 const size=U*(wide?.195:.165)*(.91+.16*z*orbit)*born*(1+.15*Math.sin(flight*Math.PI))*(1-.80*ease((flight-.58)/.42));
 return {x,y,size,born,flight,z,opacity:born*(1-ease((flight-.78)/.22)),roll:Math.cos(theta)*13*orbit};
}
