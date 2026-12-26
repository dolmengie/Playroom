// All screen-space blocking is derived from one 24-second soundtrack clock.
// Anchor the shoes in wide shots and the face in portrait shots; interpolate the camera,
// rather than jumping the actor between unrelated positions.
export type Shot='arrival'|'portrait'|'summon'|'orbit'|'impact'|'title';
export const EDIT_RATE=4/3;
export const GAME_ART=[0,1,2,4,5] as const;
export const GAME_COUNT=GAME_ART.length;
export const GAME_STARTS=[6.8,7.75,8.7,9.65,10.6] as const;
export const SUMMON_PREP_START=GAME_STARTS[0]-.95;
// One real playback second of a neutral face before closing the eyes.
export const SUMMON_NEUTRAL_START=SUMMON_PREP_START-EDIT_RATE;
export const EFFORT_START=15.25,BURST_AT=19,TITLE_PRE=19.48,TITLE_HIT=20.2;
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const shotAt=(t:number):Shot=>t<4?'arrival':t<7?'portrait':t<12?'summon':t<16.5?'orbit':t<20.2?'impact':'title';
type Key=[number,number,number,number,number,number,number];
// t, horizontal anchor, actor height / short side, head center / viewport H, arena zoom, horizontal parallax / short side, roll.
// A camera moves toward a planted host, rather than simulating forward movement with cycling legs.
export const PORTRAIT_PUSH_START=3.10,PORTRAIT_PUSH_END=4.65;
const keys:Key[]=[
 [0,.50,.74,.43,1.03,.025,0],[1.0,.50,.74,.43,1.08,.018,0],
 [2.2,.50,.74,.43,1.18,0,0],[PORTRAIT_PUSH_START,.50,.74,.43,1.27,0,0],
 [PORTRAIT_PUSH_END,.50,1.43,.40,1.55,-.035,-2],[5.3,.50,1.43,.40,1.58,-.025,-2],
 [6.7,.50,.71,.49,1.18,0,0],[9.5,.50,.71,.49,1.18,0,0],
 [11.8,.50,.72,.49,1.19,0,0],[13.25,.48,.74,.49,1.25,.055,1.5],
 [14.6,.50,.75,.49,1.26,0,0],[16.4,.52,.72,.49,1.22,-.055,-1.5],
 [17.55,.50,.77,.49,1.28,0,0],[19.4,.50,.68,.49,1.12,0,0],
 [20.2,.50,.65,.49,1.10,0,0],[24,.50,.65,.49,1.10,0,0]];
// Each beat has an actual screen event, not only an animation duration.
export const STORY_BEATS=[
 [0,'gate'],[1.15,'reveal'],[2.65,'greeting'],[4,'portrait'],[5.35,'challenge'],
 [6.8,'game-one'],[7.75,'game-two'],[8.7,'game-three'],[9.65,'game-four'],[10.6,'game-five'],
 [12,'orbit'],[14.2,'surge'],[15.25,'focus'],[17.1,'gather'],[19,'burst'],[19.48,'host-title'],[20.2,'title'],[22.05,'finale']
] as const;
export function beatAt(t:number){let beat:string=STORY_BEATS[0][1];for(const [at,name] of STORY_BEATS){if(t<at)break;beat=name;}return beat;}
export function titleAt(t:number){
 const lead=ease((t-TITLE_PRE)/.28),age=t-TITLE_HIT;
 const main=ease(age/.13),scale=age<0?1.16:age<.24?mix(1.16,.985,ease(age/.24)):mix(.985,1,ease((age-.24)/.29));
 return {lead,main,scale,hit:Math.exp(-Math.pow(age/.17,2))};
}
// Decorative light has its own continuous envelope; never change title or audio cues.
export function titleLightAt(t:number){
 const age=t-TITLE_HIT;
 const rays=ease(age/.62)*.50;
 const stars=ease((age-.12)/.88)*.72;
 const ringProgress=ease(age/1.1);
 const ringAlpha=.48*ease(age/.20)*(1-ringProgress);
 const sweep=ease((age-.32)/1.15);
 const sheen=.50*ease((age-.32)/.26)*(1-ease((age-1.24)/.23));
 return {rays,stars,ringProgress,ringAlpha,sweep,sheen};
}
// Wide/near-square screens need a raised entrance stage to reserve foreground seating.
// Blend by aspect ratio so rotation changes the framing continuously; phone portrait is unchanged.
function wideEntranceMix(W:number,H:number){return ease((W/H-.80)/.20);}
function baseCameraAt(t:number,W:number,H:number){
 const U=Math.min(W,H),idx=keys.findIndex(k=>k[0]>=t),b=keys[idx<0?keys.length-1:idx],a=keys[Math.max(0,(idx<0?keys.length-1:idx)-1)];
 const q=ease((t-a[0])/Math.max(.001,b[0]-a[0]));
 const get=(i:1|2|3|4|5|6)=>mix(a[i],b[i],q);
 // The face is at about 35% of the character SVG. Keep its screen center stable through the push-in.
 const wide=wideEntranceMix(W,H)*(1-ease((t-PORTRAIT_PUSH_START)/(PORTRAIT_PUSH_END-PORTRAIT_PUSH_START)));
 const height=(get(2)-.21*wide)*U,x=get(1)*W,headY=(get(3)-.12*wide)*H,centerY=headY+.15*height;
 // The actual SVG shoe sole is at y=214, not the nominal bottom of the box.
 const footY=centerY+(214-100.5)/249*height;
 return {x,headY,centerY,height,bg:get(4),pan:get(5)*U,roll:get(6),footY};
}
// Exact equivalence to the original 110% CSS world and its 50% 53% transform origin.
export function arenaCameraAt(c:{pan:number;bg:number;roll:number},W:number,H:number){const x=W*.5,y=H*.533,dy=(c.bg-1)*H*.09;return {x,y,dy,svgTransform:'translate('+c.pan+' '+dy+') translate('+x+' '+y+') scale('+c.bg+') rotate('+(-c.roll)+') translate('+(-x)+' '+(-y)+')',cssTransform:'translate3d('+c.pan+'px,'+dy+'px,0) scale('+c.bg+') rotate('+(-c.roll)+'deg)'};}
export const ARRIVAL_START=1.82,ARRIVAL_END=3.10;
// Foreground audience is visible before the entrance, then clears as the camera finds the host.
export function audienceAt(t:number){
 const retreat=ease((t-PORTRAIT_PUSH_START)/(PORTRAIT_PUSH_END-PORTRAIT_PUSH_START));
 const cheer=ease((t-1.42)/.34)*(1-ease((t-3.48)/.78));
 return {opacity:retreat>=1?0:1,shift:retreat*(.46+AUDIENCE_STAGE_OFFSET*1.25),scale:1+retreat*.25,cheer};
}

// Preserve portrait seating; wide screens compress the perspective into the lower foreground.
// Scale whole spectators uniformly, rather than squashing their faces or waving arms.
export const AUDIENCE_STAGE_OFFSET=.16;
export function audienceRows(W:number,H:number){
 const u=Math.min(W,H),wide=wideEntranceMix(W,H),depth=mix(1,.60,wide),offset=mix(AUDIENCE_STAGE_OFFSET,.035,wide),figure=mix(1,.75,wide);
 return [.029,.034,.040,.047,.055,.065,.079,.103,.135].map((size,i)=>{const scale=u*size*figure,spacing=scale*2.28,count=Math.ceil(W/spacing)+2;return {scale,spacing,count,y:H-u*([.294,.258,.221,.184,.147,.110,.073,.034,-.005][i]*depth+offset)};});
}
// Equivalent to former CSS bottom-center transform.
export function audienceCameraAt(t:number,W:number,H:number){const a=audienceAt(t),shift=a.shift*Math.min(W,H);return {transform:'translate(0 '+shift+') translate('+(W/2)+' '+H+') scale('+a.scale+') translate('+(-W/2)+' '+(-H)+')',shift,scale:a.scale};}
export function entranceAt(t:number){
 const door=ease((t-.38)/2.02),walk=ease((t-ARRIVAL_START)/(ARRIVAL_END-ARRIVAL_START));
 const visible=ease((t-1.03)/.58),frontLight=ease((t-1.60)/1.25);
 return {door,walk,visible,frontLight,gateOpacity:1-ease((t-3.85)/.85),scale:mix(.81,1,walk),depth:mix(.15,0,walk)};
}
export function cameraAt(t:number,W:number,H:number){
 const c=baseCameraAt(t,W,H);if(t>=ARRIVAL_END)return c;
 const e=entranceAt(t),height=c.height*e.scale,footY=c.footY-c.height*e.depth,centerY=footY-(214-100.5)/249*height;
 return {...c,height,centerY,headY:centerY-.15*height,footY};
}
// One coherent stage plane: fixed threshold during the walk, then follows the same camera as the host.
export function theatreAt(t:number,W:number,H:number){
 const c=baseCameraAt(t,W,H),e=entranceAt(t),u=Math.min(W,H),size=c.height;
 const thresholdY=c.footY-size*.15;
 const gateScale=Math.min(size*.99/380,W*.92/340),aperture=gateScale*242*(1-Math.max(.035,Math.cos(e.door*Math.PI*.49)));
 const clearance=ease((e.walk-.12)/.65),revealWidth=mix(aperture,W*2,clearance);
 return {x:c.x,y:c.footY,size,thresholdY,gateScale,aperture,revealWidth,gateOpacity:e.gateOpacity,door:e.door,walk:e.walk,
  horizon:Math.min(H,Math.max(0,thresholdY-size*.075)),floorRadius:Math.max(u*.31,size*.72)};
}
// Front-facing entrance steps. One shoe stays at the sole plane during each swing;
// the later outward-knee effort rig is untouched.
export function arrivalLegsAt(t:number){
 const rest=Math.PI/60,leg=(side:number,start:number)=>{
  const p=clamp((t-start)/.54),lift=Math.pow(Math.sin(Math.PI*p),2)*5.2,dx=side*37*Math.sin(rest)+side*Math.pow(Math.sin(Math.PI*p),2)*1.9,dy=37*Math.cos(rest)-lift;
  if(p<=0||p>=1)return {hip:-side*3,knee:0,lift:0};
  const cos=Math.max(-1,Math.min(1,(dx*dx+dy*dy-20*20-17*17)/(2*20*17))),knee=side*Math.acos(cos),hip=Math.atan2(-dx,dy)-Math.atan2(17*Math.sin(knee),20+17*Math.cos(knee));
  return {hip:hip*180/Math.PI,knee:knee*180/Math.PI,lift};
 };
 return {left:leg(-1,ARRIVAL_START),right:leg(1,ARRIVAL_START+.59)};
}
// Shared game targets: the presenter, props and camera use the same screen coordinates.
export function gameSlotAt(t:number,i:number,W:number,H:number){
 const U=Math.min(W,H),wide=W/H>1.2,spots=wide?[[.15,.24],[.85,.24],[.13,.72],[.87,.72],[.5,.135]]:[[.22,.22],[.78,.22],[.22,.69],[.78,.69],[.5,.105]];
 const [sx,sy]=spots[i],phase=t*1.75+i*1.47;
 return {x:sx*W+Math.sin(phase)*U*.027,y:sy*H+Math.cos(phase)*U*.025};
}
// Greeting smile -> neutral anticipation -> closed-eye focus, all on the same film clock.
// Preserve the original effort expression and timing for the climax.
export function hostFaceAt(t:number){
 if(t<2.65)return 'neutral';
 if(t<SUMMON_NEUTRAL_START)return 'smile';
 if(t<SUMMON_PREP_START)return 'neutral';
 if(t<EFFORT_START)return 'calm';
 if(t<BURST_AT)return 'effort';
 return 'surprise';
}
// Each summon is a deliberate prepare -> release -> confirm action on the shared clock.
export function summonActingAt(t:number){
 const cues=GAME_STARTS.map(start=>{
  const age=t-start;
  const prepare=ease((age+.48)/.22)*(1-ease((age+.25)/.25));
  const release=ease((age+.12)/.23)*(1-ease((age-.30)/.25));
  const confirm=ease((age-.29)/.17)*(1-ease((age-.48)/.19));
  return {prepare,release,confirm};
 });
 const active=ease((t-SUMMON_PREP_START)/.34)*(1-ease((t-11.18)/.28));
 const focus=active*(.63+.27*Math.max(...cues.map(q=>q.prepare+q.release*.55)));
 return {cues,active,focus,nod:Math.max(...cues.map(q=>q.prepare*.55+q.confirm*.85))*active};
}
export function gestureAt(t:number){
 const beat=(start:number,up:number,hold:number,down:number)=>ease((t-start)/up)*(1-ease((t-hold)/down));
 const greet=beat(2.65,.32,3.3,.4);
 const aims=GAME_STARTS.map(start=>beat(start-.36,.32,start+.48,.38));
 const presentL=Math.max(aims[0],aims[2],aims[4]),presentR=Math.max(aims[1],aims[3],aims[4]);
 const lift=beat(11.45,.65,13.5,.72);
 const finish=beat(15.35,.65,18.84,.34);
 return {greet,presentL,presentR,lift,finish,aims};
}
// Single burst, not a repeating strobe; the flash dissipates over the first title reveal.
export function burstAt(t:number){const age=t-BURST_AT,spread=ease(age/.19),flash=spread*(1-ease((age-.36)/.66));return {spread,flash,ring:ease(age/.72),afterglow:ease(age/.12)*(1-ease((age-.25)/1.1))};}
// One controlled breath immediately before the existing effort cue. No change to music or film timing.
export const BREATH_START=13.92, BREATH_EXHALE=14.48, BREATH_END=15.18;
export function breathAt(t:number){
 const inhale=ease((t-BREATH_START)/(BREATH_EXHALE-BREATH_START))*(1-ease((t-BREATH_EXHALE)/.37));
 const exhale=ease((t-BREATH_EXHALE)/.27)*(1-ease((t-(BREATH_EXHALE+.27))/(BREATH_END-BREATH_EXHALE-.27)));
 return {inhale,exhale,shoulder:-2.1*inhale+.85*exhale,headY:-3.2*inhale+4.2*exhale};
}
// Mouth and comic air share the same exhale clock; no autonomous CSS loop.
export function breathVisualAt(t:number){
 const age=t-BREATH_EXHALE,duration=BREATH_END-BREATH_EXHALE;
 const mouth=ease((age+.055)/.16)*(1-ease((age-.43)/.27));
 const travel=ease(age/duration);
 const air=ease(age/.11)*(1-ease((age-.40)/.30));
 return {mouth,travel,air};
}
export function tensionAt(t:number){return ease((t-EFFORT_START)/.45)*(.55+.45*ease((t-16)/2.8))*(1-ease((t-18.84)/.16));}
// Outward-knee brace with planted shoes. The legs release more gently than
// the upper-body strain; inverse kinematics keeps both ankles fixed.
export function filmBraceAt(t:number){
 const strength=ease((t-EFFORT_START)/.55)*(.55+.45*ease((t-16)/2.8))*(1-ease((t-18.62)/.38));
 const lowering=strength*(8+.90*Math.sin((t-EFFORT_START)*20)+.20*Math.sin((t-EFFORT_START)*27));
 const radians=Math.PI/180,rest=3*radians,dx=-37*Math.sin(rest),dy=37*Math.cos(rest)-lowering;
 const cosine=Math.max(-1,Math.min(1,(dx*dx+dy*dy-20*20-17*17)/(2*20*17)));
 const knee=-Math.acos(cosine),hip=Math.atan2(-dx,dy)-Math.atan2(17*Math.sin(knee),20+17*Math.cos(knee));
 return {strength,lowering,hipL:lowering===0?3:hip/radians,kneeL:lowering===0?0:knee/radians,hipR:lowering===0?-3:-hip/radians,kneeR:lowering===0?0:-knee/radians};
}
export function conductorAt(t:number){const g=gestureAt(t);return {lift:g.lift,walk:0,sweep:0};}
export function filmPoseAt(t:number,W=914,H=411){
 const g=gestureAt(t),cue=conductorAt(t),follow=gestureAt(t-.12),c=cameraAt(t,W,H),actingCue=summonActingAt(t);
 const left=Math.max(g.greet,g.presentL,g.lift,g.finish),right=Math.max(g.presentR,g.lift,g.finish);
 let lookX=0,lookY=0;
 for(let i=0;i<GAME_COUNT;i++){
  const age=t-GAME_STARTS[i],weight=ease((age+.52)/.32)*(1-ease((age-.52)/.32)),slot=gameSlotAt(t,i,W,H);
  lookX+=Math.sign(slot.x-c.x)*weight*(i===4?.12:1);lookY+=Math.max(-1,Math.min(1,(slot.y-c.headY)/(H*.25)))*weight;
 }
 const orbitLook=ease((t-11.45)/.5)*(1-ease((t-16.5)/.45));
 lookX+=Math.sin((t-12)*1.12)*.32*orbitLook;lookY-=.85*orbitLook+.9*g.finish;
 lookX=Math.max(-1,Math.min(1,lookX));lookY=Math.max(-1,Math.min(1,lookY));
 const brace=filmBraceAt(t),strain=tensionAt(t),acting=effortActingAt(t),shake=acting.body,lean=4*lookX*(1-g.lift)*(1-g.finish)-2*g.greet+1.75*shake-.85*g.finish;
 const breath=breathAt(t);
 const shoulderXL=52-1.3*left,shoulderXR=108+1.3*right,shoulderYL=127-1.8*left+acting.shoulder*1.12+breath.shoulder,shoulderYR=127-1.8*right-acting.shoulder*1.04+breath.shoulder;
 const aimAngle=(side:number,i:number)=>{
  const slot=gameSlotAt(t,i,W,H),k=c.height/249,rot=(c.roll*.35+lean)*Math.PI/180;
  const sx=side===-1?shoulderXL:shoulderXR,sy=side===-1?shoulderYL:shoulderYR,tilt=lean*Math.PI/180;
  const tx=80+(sx-80)*Math.cos(tilt)-(sy-164)*Math.sin(tilt),ty=164+(sx-80)*Math.sin(tilt)+(sy-164)*Math.cos(tilt),r=c.roll*.35*Math.PI/180;
  const x=c.x+((tx-80)*Math.cos(r)-(ty+brace.lowering-100.5)*Math.sin(r))*k,y=c.centerY+((tx-80)*Math.sin(r)+(ty+brace.lowering-100.5)*Math.cos(r))*k;
  const dx=slot.x-x,dy=slot.y-y,lx=dx*Math.cos(rot)+dy*Math.sin(rot),ly=-dx*Math.sin(rot)+dy*Math.cos(rot);
  let angle=Math.atan2(-lx,ly)*180/Math.PI;
  if(i===4)angle=side===-1?Math.min(166,Math.max(115,angle<0?angle+360:angle)):Math.max(-166,Math.min(-115,angle>0?angle-360:angle));
  return angle;
 };
 const arm=(side:number)=>{
  let shoulder=side===-1?9+55*g.greet:-9,elbow=side===-1?-9+29*follow.greet:9;
  for(let i=0;i<GAME_COUNT;i++)if(i===4||i%2===(side===-1?0:1)){
   const weight=g.aims[i],angle=aimAngle(side,i);
   const phase=actingCue.cues[i];
   // Draw the hand inward before opening it, align at release, then soften the wrist/elbow.
   shoulder=mix(shoulder,angle+side*5+side*11*phase.prepare,weight);
   elbow=mix(elbow,side*(-9-31*phase.prepare-10*phase.confirm),follow.aims[i]);
  }
  shoulder=mix(shoulder,side*-128,g.lift);elbow=mix(elbow,side*-26,follow.lift);
  // Gathering: shoulders turn toward the center, forearms close inward.
  const gather=gatherAnglesAt(t,side);shoulder=mix(shoulder,gather.shoulder,g.finish);elbow=mix(elbow,gather.elbow,follow.finish);
  const offset=side===-1?0:.78;shoulder+=side*strain*Math.sin((t-EFFORT_START)*23+offset)*2.7;elbow+=side*strain*Math.sin((t-EFFORT_START)*29+offset-.65)*2.8;return {shoulder,elbow};
 };
 const l=arm(-1),r=arm(1);
 return {...cue,w:0,y:brace.lowering,brace,lean,head:-lean*.55+10*lookX+2*g.greet+4*g.finish*(1-ease((t-17.25)/.5))+shake*.85+actingCue.nod*(3+2*lookX),
 shoulderL:l.shoulder,shoulderR:r.shoulder,elbowL:l.elbow,elbowR:r.elbow,reach:1,
 shoulderXL,shoulderXR,shoulderYL,shoulderYR,upper:22,lower:19,lookX,lookY,strain,breath};
}
export function armJointsAt(t:number,side:number,W=914,H=411,pose?:ReturnType<typeof filmPoseAt>){
 const p=pose??filmPoseAt(t,W,H),a=(side===-1?p.shoulderL:p.shoulderR)*Math.PI/180,b=(side===-1?p.elbowL:p.elbowR)*Math.PI/180;
 const sx=side===-1?p.shoulderXL:p.shoulderXR,sy=side===-1?p.shoulderYL:p.shoulderYR;
 const ex=sx-p.upper*Math.sin(a),ey=sy+p.upper*Math.cos(a);
 const wx=ex-p.lower*Math.sin(a+b),wy=ey+p.lower*Math.cos(a+b);
 return {sx,sy,ex,ey,wx,wy,a:a*180/Math.PI,b:b*180/Math.PI};
}
export function projectJoint(t:number,x:number,y:number,W:number,H:number,pose?:ReturnType<typeof filmPoseAt>,camera?:ReturnType<typeof cameraAt>){
 const c=camera??cameraAt(t,W,H),p=pose??filmPoseAt(t,W,H),k=c.height/249,rot=c.roll*.35*Math.PI/180,tilt=p.lean*Math.PI/180;
 const tx=80+(x-80)*Math.cos(tilt)-(y-164)*Math.sin(tilt),ty=164+(x-80)*Math.sin(tilt)+(y-164)*Math.cos(tilt);
 const dx=(tx-80)*k,dy=(ty+p.y-100.5)*k;
 return {x:c.x+dx*Math.cos(rot)-dy*Math.sin(rot),y:c.centerY+dx*Math.sin(rot)+dy*Math.cos(rot)};
}
export function palmsAt(t:number,W:number,H:number){
 const pose=filmPoseAt(t,W,H),camera=cameraAt(t,W,H);const arm=(side:number)=>{const j=armJointsAt(t,side,W,H,pose),angle=(j.a+j.b)*Math.PI/180;return projectJoint(t,j.wx-9*Math.sin(angle),j.wy+9*Math.cos(angle),W,H,pose,camera);};
 return [arm(-1),arm(1)] as const;
}
export function crownAt(t:number,W:number,H:number,includePalms=true){
 const U=Math.min(W,H),c=cameraAt(t,W,H),palms=includePalms?palmsAt(t,W,H):null;
 // The orbit is a stage graphic, not attached to the moving hands.
 const y=Math.max(U*.19,c.headY-U*.33);
 const surge=ease((t-14.2)/.65)*(1-ease((t-15.65)/.75));
 const radius=Math.min(W*(.34+.02*surge),U*(1.02+.08*surge),Math.min(c.x,W-c.x)-U*.15);
 return {x:c.x,y,radius,ry:U*.072,palms,coreX:W*.5,coreY:Math.max(U*.18,c.headY-U*.29)};
}
// Fixed launch projections are reused until viewport dimensions change.
let launchCache:{w:number;h:number;points:Map<number,ReturnType<typeof palmsAt>>}|undefined;
function launchPalmsAt(start:number,W:number,H:number){
 if(!launchCache||launchCache.w!==W||launchCache.h!==H)launchCache={w:W,h:H,points:new Map()};
 let result=launchCache.points.get(start);if(!result){result=palmsAt(start,W,H);launchCache.points.set(start,result);}return result;
}
// Five persistent game worlds enter from distinct edges, fill the frame, and only
// converge after the last one has had a full second of screen time.
// Pose-to-pose timing: anticipate, accelerate, impact, then settle into persistent motion.
export function gameCueAt(t:number,i:number){
 const age=t-GAME_STARTS[i],reveal=ease(age/.42),hit=Math.exp(-Math.pow((age-.49)/.15,2)),focus=ease(age/.28)*(1-ease((age-.72)/.4));
 return {reveal,hit,focus,phase:age<0?'waiting':age<.32?'anticipation':age<.56?'strike':age<.85?'settle':'live'};
}
export function propAt(t:number,i:number,W:number,H:number){
 const U=Math.min(W,H),wide=W/H>1.2,c=cameraAt(t,W,H);
 const start=GAME_STARTS[i],cue=gameCueAt(t,i),born=ease((t-start)/.72),orbit=ease((t-12)/1.4),flight=Math.pow(ease((t-17.1-i*.055)/1.65),1.5);
 if(born===0)return {x:c.x,y:c.headY,size:0,born,flight,z:0,opacity:0,roll:0};
 const crown=crownAt(t,W,H,false),slot=gameSlotAt(t,i,W,H),phase=t*1.75+i*1.47;
 // The presenter initiates the action: game travels from the indicated hand toward its zone.
 const launch=launchPalmsAt(start,W,H),origin=i===4?{x:(launch[0].x+launch[1].x)/2,y:(launch[0].y+launch[1].y)/2}:launch[i%2];
 const side=i%2===0?-1:1;
 const size0=U*(wide?(i===4?.215:.255):.205),pulse=1+.035*Math.sin(phase);
 // Intro position is clamped by the growing object radius; no clipped labels.
 const size=size0*born*pulse*(1+.075*cue.hit)*(1-.23*orbit)*(1-.82*ease((flight-.42)/.58));
 const bx=mix(origin.x,slot.x,born),by=mix(origin.y,slot.y,born);
 const theta=i*Math.PI*2/GAME_COUNT+(t-12)*1.08+ease((t-14.2)/2.3)*1.45+(t>=EFFORT_START?Math.pow(t-EFFORT_START,2)*.35:0),z=Math.sin(theta);
 const rx=crown.radius;
 // An overhead arc with a higher back half avoids the host and keeps five objects distinct.
 const orbitX=crown.x+Math.cos(theta)*rx,orbitY=crown.y+z*crown.ry;
 const pad=size*.5+U*.018;
 const x=Math.max(pad,Math.min(W-pad,mix(mix(bx,orbitX,orbit),crown.coreX,flight)));
 const y=Math.max(pad,Math.min(H-pad,mix(mix(by,orbitY,orbit),crown.coreY,flight)));
 return {x,y,size,born,flight,z,opacity:born*(1-ease((flight-.85)/.15)),roll:side*5*Math.sin(phase)*(1-orbit)+Math.cos(theta)*13*orbit};
}

// Match the original CSS 1px border centerline and its unchanged opacity envelope.
export function orbitRingAt(t:number,crown:{x:number;y:number;radius:number;ry:number},out:number){const rise=ease((t-12)/1.4),power=rise*(1-ease((t-17.1)/1.7))*.65*(1-out),orbit=rise*(1-ease((t-17.1)/1.85));return {cx:crown.x,cy:crown.y,rx:Math.max(0,crown.radius-.5),ry:Math.max(0,crown.ry-.5),opacity:power*orbit};}

// Keep the original path geometry and timing. Compensate only the excess alpha when a
// bright stroke crosses the upper half of the already-visible thin orbit ring.
export function overheadLineAlpha(alpha:number,ring:ReturnType<typeof orbitRingAt>,points:ReadonlyArray<{x:number;y:number}>,width:number){
 if(alpha<=0||ring.opacity<=0||ring.rx<=0||ring.ry<=0||points.length<2)return alpha;
 let overlap=0;const band=Math.max(1,width*1.6+1);
 for(let i=0;i<=32;i++){const s=i/32,k=1-s;let x:number,y:number;
  if(points.length===3){x=k*k*points[0].x+2*k*s*points[1].x+s*s*points[2].x;y=k*k*points[0].y+2*k*s*points[1].y+s*s*points[2].y;}
  else if(points.length===4){x=k*k*k*points[0].x+3*k*k*s*points[1].x+3*k*s*s*points[2].x+s*s*s*points[3].x;y=k*k*k*points[0].y+3*k*k*s*points[1].y+3*k*s*s*points[2].y+s*s*s*points[3].y;}
  else{x=mix(points[0].x,points[1].x,s);y=mix(points[0].y,points[1].y,s);}
  const dx=(x-ring.cx)/ring.rx,dy=(y-ring.cy)/ring.ry,r=Math.hypot(dx,dy),distance=Math.abs(r-1)*Math.min(ring.rx,ring.ry);
  overlap=Math.max(overlap,(1-ease(distance/band))*ease(-dy/.25));
 }
 return alpha*(1-ring.opacity*(140/255)*.45*overlap);
}

// Comic game-world panels are screen-space compositions, not enlargements of toys.
// They occupy five distinct cells around the host. At assembly the panel contracts
// into its own existing prop path, so SVG and WebGL have one shared transition.
export function comicPanelAt(t:number,i:number,W:number,H:number,prop?:ReturnType<typeof propAt>){
 const U=Math.min(W,H),wide=W/H>=.68,age=t-GAME_STARTS[i];
 const xSlots=wide?[.145,.855,.175,.83,.515]:[.225,.78,.24,.78,.51];
 const ySlots=wide?[.235,.295,.765,.695,.125]:[.29,.302,.725,.80,.085];
 const cx=xSlots[i]*W,cy=ySlots[i]*H;
 const fullW=Math.min(W*(wide?(i===4?.27:.275):(i===4?.50:.435)),U*(wide?(i===4?.56:.72):.53));
 const fullH=Math.min(H*(i===4?(wide?.177:.13):.263),U*(wide?(i===4?.205:.285):(i===4?.25:.30)));
 const popAge=age-.10,enter=ease(popAge/.32),hit=Math.exp(-Math.pow((popAge-.25)/.13,2));
 const collapse=ease((t-(11.95+i*.055))/1.12),objectMix=ease((collapse-.24)/.76);
 const q=prop??propAt(t,i,W,H),scale=.68+.32*enter+.075*hit*enter+.016*Math.sin(Math.max(0,popAge-.31)*14)*Math.exp(-Math.max(0,popAge-.31)*6)*enter;
 const w=mix(fullW*scale,Math.max(1,q.size),collapse),h=mix(fullH*scale,Math.max(1,q.size),collapse);
 const offset=(i===4?0:(i%2===0?-1:1))*U*.095*(1-enter);
 const roll=([-5.0,4.0,3.5,-4.8,2.0][i]+(i%2===0?-1:1)*6*(1-enter))*(1-collapse);
 const a=roll*Math.PI/180,hw=(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*h)/2,hh=(Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*h)/2;
 const bounce=Math.sin(Math.max(0,popAge)*11+i*.31)*U*.016*Math.exp(-Math.max(0,popAge)*3.6)*enter*(1-collapse);
 const x=Math.max(hw+U*.008,Math.min(W-hw-U*.008,mix(cx+offset,q.x,collapse)));
 const y=Math.max(hh+U*.008,Math.min(H-hh-U*.008,mix(cy-(i===4?U*.045*(1-enter):0)+bounce,q.y,collapse)));
 return {x,y,w,h,hw,hh,roll,enter,hit,collapse,objectMix,opacity:enter*(1-objectMix),fullW,fullH};
}
export function comicObjectMix(t:number,i:number){
 return ease((ease((t-(11.95+i*.055))/1.12)-.24)/.76);
}
// Rounded textile centerline: no separate cap or outlined elbow joint.
export function fabricPath(sx:number,sy:number,ex:number,ey:number,wx:number,wy:number){
 const beforeX=mix(sx,ex,.78),beforeY=mix(sy,ey,.78),afterX=mix(ex,wx,.22),afterY=mix(ey,wy,.22);
 return 'M'+sx+' '+sy+' L'+beforeX+' '+beforeY+' Q'+ex+' '+ey+' '+afterX+' '+afterY+' L'+wx+' '+wy;
}
// Arms lead with shoulders, then elbows, then wrists; no high-frequency joint shaking.
export function gatherAnglesAt(t:number,side:number){
 const local=t-(side===1?.065:0),blend=(start:number,end:number)=>ease((local-start)/(end-start));
 const prepare=blend(15.35,16.18),rise=blend(16.87,17.66),close=blend(17.66,18.58);
 const shoulder=mix(mix(mix(9,43,prepare),111,rise),151,close);
 const elbow=mix(mix(mix(-9,80,prepare),57,rise),49,close);
 return {shoulder:-side*shoulder,elbow:-side*elbow};
}

export function visualPropAt(t:number,i:number,W:number,H:number,prop?:ReturnType<typeof propAt>,panel?:ReturnType<typeof comicPanelAt>){
 const q=prop??propAt(t,i,W,H);if(t>=13.4)return q;const f=panel??comicPanelAt(t,i,W,H,q);
 return {...q,x:f.collapse<1?f.x:q.x,y:f.collapse<1?f.y:q.y,size:q.size*(.65+.35*f.objectMix),opacity:q.opacity*f.objectMix};
}

export function filmHandOpenAt(t:number,side:number){
 const g=gestureAt(t),present=side===-1?g.presentL:g.presentR;
 const acting=summonActingAt(t);
 const staged=Math.max(0,...acting.cues.map((q,i)=>(i===4||i%2===(side===-1?0:1))?g.aims[i]*(.20+.70*q.release+.27*q.confirm):0));
 const hand=mix(.83*present,staged,acting.active);
 return Math.max(.07,.74*g.greet*(side===-1?1:0),hand,.94*g.lift,.72*g.finish*(1-.32*ease((t-17.7)/.95)));
}
export function filmHandPath(open:number,side:number){
 const q=clamp(open),m=(a:number,b:number)=>mix(a,b,q),x=(v:number)=>v*(side===-1?1:-1);
 return 'M'+x(-4.4)+' -2 Q'+x(-6.2)+' '+m(0,1)+' '+x(m(-5.8,-8))+' '+m(4,5)+' Q'+x(m(-7,-11))+' '+m(7,6)+' '+x(m(-4.8,-6.3))+' '+m(8,8)+' L'+x(m(-4.4,-5))+' '+m(10,13)+' Q'+x(m(-2.3,-4.8))+' '+m(13,16)+' '+x(m(-1.3,-2.4))+' '+m(11,13)+' L'+x(m(.3,-.8))+' '+m(11,15)+' Q'+x(m(2,1))+' '+m(13,17)+' '+x(m(2.9,3))+' '+m(10,13)+' L'+x(m(4.1,5.5))+' '+m(10,12)+' Q'+x(m(6.4,7.6))+' '+m(7,10)+' '+x(m(5.8,7.1))+' '+m(4,4)+' Q'+x(5.4)+' 0 '+x(4.4)+' -2Z';
}

// Effort is deliberately exaggerated. Multi-frequency offsets share the planted-foot brace.
export function effortActingAt(t:number){
 const strength=tensionAt(t),phase=t-EFFORT_START;
 const body=strength*(.72*Math.sin(phase*20)+.28*Math.sin(phase*27+.5));
 const shoulder=strength*Math.sin(phase*23+.45),wrist=strength*Math.sin(phase*29-.65);
 const heat=ease((t-EFFORT_START)/(BURST_AT-EFFORT_START-.16));
 const flush=.72*ease((t-EFFORT_START)/.70)*(.36+.64*heat)*(1-ease((t-18.80)/.20));
 const heatFront=mix(249,108,heat);
 return {strength,body,shoulder,wrist,flush,heat,heatFront};
}

// A curved light stroke grows from the actual hand projection, then retracts from the root.
export function energyStrokeAt(t:number,i:number,W:number,H:number,panel?:ReturnType<typeof comicPanelAt>){
 const age=t-GAME_STARTS[i],u=Math.min(W,H),side=i%2===0?0:1;
 const origin=palmsAt(t,W,H)[side],p=panel??comicPanelAt(t,i,W,H);
 const grow=ease((age+.22)/.48),baseTail=Math.min(grow,ease((age+.10)/.48)),tail=baseTail>0?Math.max(Math.min(baseTail,grow*.025),2*baseTail-grow):0,alpha=ease((age+.25)/.08)*(1-ease((age-.42)/.25));
 const dx=p.x-origin.x,dy=p.y-origin.y,length=Math.max(1,Math.hypot(dx,dy)),bend=(i%2===0?-1:1)*Math.min(length*.19,u*.10);
 const cx=(origin.x+p.x)/2-dy/length*bend,cy=(origin.y+p.y)/2+dx/length*bend;
 const point=(v:number)=>({x:(1-v)*(1-v)*origin.x+2*(1-v)*v*cx+v*v*p.x,y:(1-v)*(1-v)*origin.y+2*(1-v)*v*cy+v*v*p.y});
 const end=point(grow),start=point(Math.min(tail,grow)),steps=12;
 const d=Array.from({length:steps+1},(_,k)=>{const v=point(mix(Math.min(tail,grow),grow,k/steps));return (k?'L':'M')+v.x.toFixed(2)+' '+v.y.toFixed(2);}).join(' ');
 return {d,x:end.x,y:end.y,startX:start.x,startY:start.y,originX:origin.x,originY:origin.y,alpha,grow,tail,tip:1-ease((age-.30)/.30),width:u*.009};
}

// Shared cloth gradient, tucked-in attachment, no outlined shoulder ball.
export function filmSleeveAt(t:number,side:number,W=914,H=411){
 const j=armJointsAt(t,side,W,H),rootX=j.sx-side*9,rootY=j.sy-1.5;
 const seamX=j.sx-side*2.8,seamY=j.sy;
 const startX=mix(seamX,j.ex,.24),startY=mix(seamY,j.ey,.24);
 const shoulder='M'+rootX+' '+rootY+' Q'+seamX+' '+(seamY-1.6)+' '+startX+' '+startY;
 const main=fabricPath(startX,startY,j.ex,j.ey,j.wx,j.wy);
 return {rootX,rootY,shoulder,main,joinX:startX,joinY:startY,wx:j.wx,wy:j.wy};
}

// Body light follows the effort beat only; the earlier summons and entrance are unchanged.
export function bodyRadianceAt(t:number){
 const rise=ease((t-EFFORT_START)/.40);
 const build=.58+.42*ease((t-EFFORT_START-.35)/(BURST_AT-EFFORT_START-.80));
 const release=1-ease((t-(BURST_AT-.28))/.28);
 return rise*build*release;
}

// Lighting is driven by the same film clock as the hand and camera choreography.
export function openingLightAt(t:number){
 const entrance=ease((t-.45)/1.35)*(1-ease((t-3.55)/1.1));
 const portrait=ease((t-3.7)/.65)*(1-ease((t-6.1)/.6));
 const presentation=Math.max(0,...GAME_STARTS.map(s=>ease((t-s+.16)/.30)*(1-ease((t-s-.22)/.58))));
 const orbit=ease((t-11.8)/1.1)*(1-ease((t-16.6)/.75));
 const gather=ease((t-16.4)/1.75)*(1-ease((t-BURST_AT)/.18));
 const age=t-BURST_AT,after=ease(age/.22)*(1-ease((age-.32)/1.05));
 const titleGlow=ease((t-TITLE_HIT)/.30)*(1-ease((t-23.3)/.7));
 return {entrance,portrait,presentation,orbit,gather,after,titleGlow};
}

// Deterministic local discharges: no random geometry changes during playback.
export const ELECTRIC_STARTS=[15.64,16.18,16.72,17.18,17.53,17.82,18.06,18.28,18.49,18.70] as const;
export const ELECTRIC_DURATION=.25;
const electricRandom=(i:number)=>{const x=Math.sin(i*127.1+71.3)*43758.5453;return x-Math.floor(x);};
export function electricGeometry(id:number){
 const i=id%ELECTRIC_STARTS.length,lane=Math.floor(id/ELECTRIC_STARTS.length),p=ease(i/(ELECTRIC_STARTS.length-1)),side=(i+lane)%2===0?-1:1,anchorY=[-.16,.02,.17,-.04,.28,-.22,.10,.23][(i+lane*3)%8],seed=100+id*37;
 const count=7+id%3,reach=.15+.10*p,origin={x:side*(.19+.035*electricRandom(seed)),y:anchorY},points=[origin];
 for(let j=1;j<=count;j++){const f=j/count,zig=(electricRandom(seed+j)-.5)*.11*(.65+.35*Math.sin(f*Math.PI));points.push({x:origin.x+side*(reach*f+zig*.42),y:origin.y+(electricRandom(seed+15)-.5)*.24*f+zig});}
 const path=(pts:ReadonlyArray<{x:number;y:number}>)=>pts.map((q,i)=>(i?'L':'M')+q.x.toFixed(4)+' '+q.y.toFixed(4)).join(' ');
 const forks=[2,4].map((j,k)=>{const q=points[j],dir=k===0?-1:1;return path([q,{x:q.x+side*.045,y:q.y+dir*.065},{x:q.x+side*.075,y:q.y+dir*.045},{x:q.x+side*(.095+.025*p),y:q.y+dir*.11}]);});
 return {id,main:path(points),branches:forks.join(' '),x:origin.x+side*reach*.45,y:origin.y,reach,side,width:.008+.006*p};
}
export const ELECTRIC_ARC_COUNT=ELECTRIC_STARTS.length*3;
export function electricAt(t:number){
 return Array.from({length:ELECTRIC_ARC_COUNT},(_,id)=>{const i=id%ELECTRIC_STARTS.length,lane=Math.floor(id/ELECTRIC_STARTS.length),start=ELECTRIC_STARTS[i],age=t-start-lane*.018,p=ease(i/(ELECTRIC_STARTS.length-1)),enabled=lane===0||(lane===1&&i>=3)||(lane===2&&i>=6),pulse=enabled?ease(age/.055)*(1-ease((age-.095)/(.155-lane*.018))):0,scale=lane===0?1:lane===1?.77:.59;return {id,opacity:pulse*(.48+.47*p)*scale,angle:(id*137.5)%360,light:pulse*(.25+.65*p)*scale};});
}
