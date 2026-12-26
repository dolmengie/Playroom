import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const {ease,cameraAt,propAt,conductorAt,crownAt,palmsAt,shotAt,beatAt,filmPoseAt,STORY_BEATS,EDIT_RATE,GAME_COUNT,GAME_STARTS,SUMMON_PREP_START,SUMMON_NEUTRAL_START,titleAt,titleLightAt,gameCueAt,hostFaceAt,gestureAt,burstAt,tensionAt,BURST_AT,TITLE_PRE,armJointsAt,gameSlotAt,projectJoint,filmBraceAt,comicPanelAt,comicObjectMix,visualPropAt,fabricPath,gatherAnglesAt,filmHandOpenAt,filmHandPath,filmSleeveAt,effortActingAt,openingLightAt,bodyRadianceAt,energyStrokeAt,electricAt,electricGeometry,ELECTRIC_DURATION,ELECTRIC_STARTS,ELECTRIC_ARC_COUNT,audienceAt,orbitRingAt,overheadLineAlpha,arenaCameraAt,audienceCameraAt,audienceRows,AUDIENCE_STAGE_OFFSET,PORTRAIT_PUSH_START,PORTRAIT_PUSH_END,entranceAt,theatreAt,arrivalLegsAt,ARRIVAL_START,ARRIVAL_END,breathAt,breathVisualAt,BREATH_START,BREATH_EXHALE,BREATH_END,EFFORT_START}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/HeroBlocking.ts','utf8'))).toString('base64'));
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]]){
 let prev=null;
 for(let n=0;n<=2400;n++){
  const t=n/100,c=cameraAt(t,w,h);assert.ok(c.headY>h*.25&&c.headY<h*.70);
  if(prev)assert.ok(Math.abs(c.height-prev.height)<Math.min(w,h)*.04,'camera size continuity');
  prev=c;
  for(let i=0;i<GAME_COUNT;i++){const p=propAt(t,i,w,h);assert.ok(Number.isFinite(p.x+p.y+p.size));assert.ok(p.x-p.size/2>=-2&&p.x+p.size/2<=w+2,'prop horizontally inside frame');assert.ok(p.y-p.size/2>=-2&&p.y+p.size/2<=h+2,'prop vertically inside frame');if(t<GAME_STARTS[i])assert.equal(p.opacity,0);if(t>=GAME_STARTS[i]+.72&&t<=17.1)assert.ok(p.opacity>.999,'persistent game');if(t>=13.4&&t<=17.1){const hands=palmsAt(t,w,h);assert.ok(p.y+p.size/2<Math.min(...hands.map(p=>p.y)),'entire object above both palms');assert.ok(p.y+p.size/2<c.headY-Math.min(w,h)*.04,'object above face');}}
  if(t>=12.5&&t<=17.5){const ring=crownAt(t,w,h);assert.ok(ring.y<Math.min(...ring.palms.map(p=>p.y)),'orbital plane above hands');}
  if(t>=12.1&&t<=13.5)assert.ok(conductorAt(t).lift>.95,'assembly cue during lift');if(t>=14.23&&t<17)assert.equal(conductorAt(t).lift,0,'host releases arms after assembly');
 }
}
assert.equal(24/EDIT_RATE,18);assert.equal(STORY_BEATS.length,18);for(let i=0;i<STORY_BEATS.length;i++){const [t,id]=STORY_BEATS[i];assert.equal(beatAt(t),id);if(i)assert.ok(t-STORY_BEATS[i-1][0]<=3);}for(let t=0;t<7;t+=.01){const p=filmPoseAt(t);assert.equal(p.walk,0);assert.equal(p.y,0);}assert.equal(GAME_COUNT,5);for(let i=0;i<GAME_COUNT;i++){const s=GAME_STARTS[i];assert.equal(gameCueAt(s-.1,i).phase,'waiting');assert.equal(gameCueAt(s+.2,i).phase,'anticipation');assert.ok(gameCueAt(s+.49,i).hit>.99);assert.equal(gameCueAt(s+1,i).phase,'live');}for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let n=1132;n<=1200;n++){const t=n/100,c=cameraAt(t,w,h),ps=Array.from({length:GAME_COUNT},(_,i)=>propAt(t,i,w,h));for(let i=0;i<ps.length;i++){const p=ps[i];assert.ok(Math.abs(p.x-c.x)>=p.size*.5+c.height*.27||Math.abs(p.y-c.headY)>=p.size*.5+c.height*.24,'game avoids face in completed introduction');for(let j=i+1;j<ps.length;j++){const q=ps[j];assert.ok(Math.abs(p.x-q.x)>=(p.size+q.size)*.5||Math.abs(p.y-q.y)>=(p.size+q.size)*.5,'five introductions do not overlap');}}}assert.equal(titleAt(19.8).lead,1);assert.equal(titleAt(19.8).main,0);assert.equal(titleAt(20.5).main,1);
assert.equal(shotAt(20.2),'title');assert.equal(conductorAt(20.2).lift,0);
console.log('Hero blocking: 4 viewport sizes, 24s sampled at 100Hz, continuous camera, safe prop bounds, synchronized conducting and overhead orbit clearance.');

assert.equal(hostFaceAt(0),'neutral');assert.equal(hostFaceAt(3),'smile');assert.equal(hostFaceAt(8),'calm');assert.equal(hostFaceAt(10.8),'calm');assert.equal(hostFaceAt(12.5),'calm');assert.equal(hostFaceAt(14),'calm');assert.equal(hostFaceAt(19),'surprise');assert.equal(hostFaceAt(16.5),'effort');assert.equal(hostFaceAt(18.5),'effort');
for(let n=0;n<=2400;n++){const t=n/100,p=filmPoseAt(t);assert.equal(p.reach,1,'arm length remains anatomical');if([0,1,2,4,5,15,20,23].some(v=>Math.abs(t-v)<.005)){assert.equal(p.shoulderL,9);assert.equal(p.shoulderR,-9);assert.equal(p.shoulderL+p.elbowL,0);assert.equal(p.shoulderR+p.elbowR,0);}}
assert.ok(gestureAt(12.5).lift>.99);assert.equal(gestureAt(15).lift,0);
console.log('Natural arm rest, short presentation and assembly gestures passed.');

for(let n=0;n<=2400;n++){const t=n/100;for(const side of [-1,1]){const j=armJointsAt(t,side);assert.ok(Math.abs(Math.hypot(j.ex-j.sx,j.ey-j.sy)-22)<1e-8);assert.ok(Math.abs(Math.hypot(j.wx-j.ex,j.wy-j.ey)-19)<1e-8);}}
const rest=armJointsAt(0,-1),present=armJointsAt(6.9,-1);assert.ok(Math.abs(present.a-rest.a)>60);assert.ok(present.sy<rest.sy-1&&present.sy>rest.sy-2.1,'Shoulder articulates without shrugging');assert.ok(Math.abs(present.ex-rest.ex)>10);assert.ok(Math.abs(filmPoseAt(6.9).lean)>3);assert.ok(Math.abs(filmPoseAt(15).lean)<2);
console.log('Shoulder translation, upper-arm rotation, elbow chain and chest participation passed.');

for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let i=0;i<4;i++){
 const t=GAME_STARTS[i]+.25,side=i%2===0?-1:1,j=armJointsAt(t,side,w,h),s=projectJoint(t,j.sx,j.sy,w,h),p=projectJoint(t,j.wx,j.wy,w,h),q=gameSlotAt(t,i,w,h);
 const dx=p.x-s.x,dy=p.y-s.y,tx=q.x-s.x,ty=q.y-s.y,cos=(dx*tx+dy*ty)/(Math.hypot(dx,dy)*Math.hypot(tx,ty));
 assert.ok(cos>.94,'hand direction matches game target');assert.ok(filmPoseAt(t,w,h).lookX*side>.7,'head turns toward game');
}
assert.ok(filmPoseAt(12.5).lookY<-.7);assert.ok(filmPoseAt(17.5).lookY<-.7);console.log('Shared game targets, directed body acting and gathering attention passed.');

for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let i=0;i<5;i++){const t=GAME_STARTS[i],p=propAt(t+.03,i,w,h),hands=palmsAt(t,w,h),o=i===4?{x:(hands[0].x+hands[1].x)/2,y:(hands[0].y+hands[1].y)/2}:hands[i%2];assert.ok(Math.hypot(p.x-o.x,p.y-o.y)<Math.min(w,h)*.03,'game launches from presenter hand');}assert.ok(Math.abs(armJointsAt(17.95,-1).a)>Math.abs(armJointsAt(17.3,-1).a),'arms close toward center as games converge');

for(let n=1525;n<=1899;n++){assert.equal(hostFaceAt(n/100),'effort');}for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let i=0;i<5;i++){const p=propAt(17.1,i,w,h),q=propAt(18.98,i,w,h),c=crownAt(18.98,w,h);assert.ok(Math.hypot(q.x-c.coreX,q.y-c.coreY)<Math.hypot(p.x-c.coreX,p.y-c.coreY));}console.log('Focused closed-eye gathering and convergence passed.');

for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let i=0;i<GAME_COUNT;i++){assert.equal(propAt(BURST_AT,i,w,h).opacity,0,'all games collected before flash');}assert.equal(burstAt(18.99).flash,0);assert.ok(burstAt(19.25).flash>.99);assert.equal(burstAt(19.25).spread,1);assert.equal(burstAt(20.1).flash,0);assert.equal(titleAt(19.25).lead,0);assert.ok(tensionAt(18.5)>.8);assert.equal(tensionAt(19),0);for(let n=0;n<=2400;n++)assert.notEqual(hostFaceAt(n/100),'wink');console.log('Long effort, full collection, single exposure and banner timing passed.');

// Announcer begins with the host title and does not replay on later frames.
const voiceSrc=readFileSync('src/introVoice.ts','utf8');const voiceCode=stripTypeScriptTypes(voiceSrc);const {INTRO_VOICE_START,INTRO_VOICE_LIMIT,voiceCueAt,INTRO_VOICE_URL,primeIntroVoice,playIntroVoice}=await import('data:text/javascript;base64,'+Buffer.from(voiceCode).toString('base64'));
assert.ok(Math.abs(INTRO_VOICE_START*EDIT_RATE-TITLE_PRE)<.03);assert.ok(INTRO_VOICE_LIMIT<18);
assert.equal(voiceCueAt(14,false,true),false);assert.equal(voiceCueAt(INTRO_VOICE_START,false,true),true);assert.equal(voiceCueAt(INTRO_VOICE_START,true,true),false);assert.equal(voiceCueAt(INTRO_VOICE_START,false,false),false);assert.equal(voiceCueAt(16,false,true),false);
assert.equal(INTRO_VOICE_URL,'/audio/brain-survival-announcer.mp3');
const voiceAsset=readFileSync('public'+INTRO_VOICE_URL);
assert.equal(voiceAsset.length,6240,'verified recorded MP3 size');
assert.equal(voiceAsset[0],255);assert.equal(voiceAsset[1],243);
assert.ok(!voiceSrc.includes('SpeechSynthesisUtterance'));
let started=0,stopped=0,ended=0,decoded=0,source;
globalThis.window={AudioContext:class{
 state='running';destination={};
 decodeAudioData(){decoded++;return Promise.resolve({duration:1.56});}
 createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
 createBufferSource(){return source={connect(){},disconnect(){},start(){started++;},stop(){stopped++;},onended:null};}
}};
globalThis.Audio=class{load(){}};
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(6240)});
primeIntroVoice();await new Promise(r=>setTimeout(r,0));assert.equal(decoded,1);
let cancel=playIntroVoice(.8,()=>ended++);assert.equal(started,1);source.onended();cancel();assert.equal(ended,1);
cancel=playIntroVoice(.8,()=>ended++);cancel();cancel();assert.equal(stopped,1);assert.equal(ended,2);
playIntroVoice(0,()=>ended++);assert.equal(ended,3);assert.equal(started,2);
console.log('Recorded announcer asset, timing, playback, cancellation and mute verified.');
const mixer=readFileSync('scripts/generate-intro-audio.mjs','utf8');const hero=readFileSync('src/HeroOpening.tsx','utf8');assert.ok(mixer.includes('voiceStart=14.61')&&mixer.includes('voiceStats.rms>.025')&&mixer.includes('v24/intro.wav'));assert.ok(!hero.includes('playIntroVoice('),'No duplicate or blocked second playback');

assert.ok(mixer.includes('mixAnnouncer(bus,voice,rate,voiceStart)')&&!mixer.includes('1-.86*duck'),'No orchestra ducking during recorded voice');assert.ok(mixer.includes('place(score,0,.19,0,1.3,.42,.8)')&&mixer.includes('.72/z.peak)*sourceGain'),'Exactly 20% source gain reduction after peak cap');

for(const fps of [15,20,24,25,30,40,50,60,90,120]){
 let prev=hostFaceAt(0),changes=[];
 for(let i=1;i<=24*fps;i++){const t=i/fps,next=hostFaceAt(t);if(next!==prev){changes.push([t,next]);prev=next;}}
 assert.deepEqual(changes.map(x=>x[1]),['smile','neutral','calm','effort','surprise']);
 assert.ok(Math.abs((changes[2][0]-changes[1][0])/EDIT_RATE-1)<=1/(fps*EDIT_RATE)+1e-9,'Neutral hold lasts one playback second within one sample');
 const expectedTimes=[2.65,SUMMON_NEUTRAL_START,SUMMON_PREP_START,15.25,19];for(let i=0;i<expectedTimes.length;i++)assert.ok(changes[i][0]-expectedTimes[i]>=-1e-9&&changes[i][0]-expectedTimes[i]<=1/fps+1e-9);
 for(let i=Math.ceil(12*fps);i<15.25*fps;i++)assert.equal(hostFaceAt(i/fps),'calm','Closed eyes remain relaxed during initial collection');
 for(let i=Math.ceil(15.25*fps);i<19*fps;i++)assert.equal(hostFaceAt(i/fps),'effort','Original effort preserved');
 for(let t=4;t<SUMMON_NEUTRAL_START;t+=.01)assert.equal(hostFaceAt(t),'smile','Greeting portrait stays stable');for(let t=SUMMON_NEUTRAL_START;t<SUMMON_PREP_START;t+=.01)assert.equal(hostFaceAt(t),'neutral','Neutral anticipation stays stable before eye closure');for(let t=GAME_STARTS[0];t<11.9;t+=.01)assert.equal(hostFaceAt(t),'calm','Relaxed closed eyes during launch');
 console.log('Face continuity review '+fps+' fps: five intentional cues, stable neutral preparation');
}
const rig=readFileSync('src/Character.tsx','utf8');
assert.ok(rig.includes('data-calm-composite="continuous"')&&rig.includes('data-calm-lids="relaxed"')&&rig.includes("desired==='calm'?'smile'")&&rig.includes('translate(0 341) scale(1 -1)'),'Calm uses original closed eyelids and independent mouth layers');
assert.ok(rig.includes("visibility=\"hidden\" style={{transition:'none'}}")&&rig.includes("layer.dataset.feature===visible")&&rig.includes("data-smile-composite=\"continuous\"")&&!rig.includes('opacity 90ms'));
assert.ok(!hero.includes('setFace('),'Face follows rig clock without separate React render');
assert.ok(readFileSync('src/WelcomeStage.tsx','utf8').includes('primeFilmFaces()'));

for(const fps of [15,20,24,25,30,40,50,60,90,120]){
 let prev=0;
 for(let i=0;i<=24*fps;i++){
  const t=i/fps,b=filmBraceAt(t),pose=filmPoseAt(t),rad=Math.PI/180;
  assert.ok(Number.isFinite(b.hipL+b.kneeL+b.lowering));
  assert.ok(b.lowering>=0&&b.lowering<9);
  assert.ok(Math.abs(b.lowering-prev)<4,'Controlled squat, no position jump');prev=b.lowering;
  assert.equal(pose.y,b.lowering);
  if(t<=15.25||t>=19)assert.ok(b.lowering<1e-9);
  for(const side of [-1,1]){
   const a=(side===-1?b.hipL:b.hipR)*rad,k=(side===-1?b.kneeL:b.kneeR)*rad;
   const kneeX=-20*Math.sin(a),footX=kneeX-17*Math.sin(a+k),footY=b.lowering+20*Math.cos(a)+17*Math.cos(a+k);
   assert.ok(Math.abs(footX-side*37*Math.sin(3*rad))<1e-7,'Planted foot x');
   assert.ok(Math.abs(footY-37*Math.cos(3*rad))<1e-7,'Planted foot y');
   if(b.lowering>3)assert.ok(side*kneeX>side*footX+5,'Knees bend outward');
  }
 }
 assert.ok(filmBraceAt(18.4).lowering>6);
 assert.equal(hostFaceAt(18.4),'effort');
 console.log('Braced stance review '+fps+' fps: feet planted, knees outward, smooth release');
}

// Theatre entrance: gate stays shut for anticipation, swings smoothly, the host walks on the same floor plane.
for(const [w,h] of [[320,570],[360,640],[390,740],[914,411],[1440,900]])for(const fps of [15,20,24,25,30,40,50,60,90,120]){
 let last=0;
 for(let i=0;i<=4*fps;i++){
  const time=i/fps,e=entranceAt(time),stage=theatreAt(time,w,h),cam=cameraAt(time,w,h),legs=arrivalLegsAt(time);
  assert.ok(e.door>=last-1e-9&&e.door<=1,'Door opens monotonically');last=e.door;
  assert.ok(Math.abs(cam.footY-(cam.centerY+(214-100.5)/249*cam.height))<1e-7,'Sole is projected from the actual SVG geometry');
  assert.ok(cam.footY<=stage.y+1e-7&&cam.footY>=stage.thresholdY-1e-7,'Walk remains on threshold-to-stage plane');
  assert.ok(legs.left.lift<1e-7||legs.right.lift<1e-7,'At least one shoe planted');
  assert.ok(Number.isFinite(legs.left.hip+legs.right.hip+legs.left.knee+legs.right.knee));
  assert.ok(stage.thresholdY>0&&stage.thresholdY<h&&stage.gateScale>0);
  if(time<.38){assert.equal(e.door,0);assert.equal(e.visible,0);}
  if(time>=ARRIVAL_END){assert.equal(e.walk,1);assert.equal(e.door,1);assert.equal(legs.left.lift,0);assert.equal(legs.right.lift,0);}
 }
}
assert.ok(entranceAt(1.2).door>.1&&entranceAt(1.2).door<.6);
assert.equal(entranceAt(4.7).gateOpacity,0);
assert.ok(readFileSync('src/HeroTheatre.tsx','utf8').includes('matrix('),'Hinged leaves, not sliding panels');
console.log('Theatre arrival: 5 viewports x 10 frame rates, sole projection, grounded steps, hinged opening and fixed soundtrack timing.');

assert.ok(readFileSync('src/HeroOpening.tsx','utf8').includes('stage.revealWidth'),'Host stays inside the opening until crossing the threshold');

// Twenty review passes, each with ten distinct visual/motion geometry criteria at ten times.
const reviewSizes=[[320,570],[360,640],[390,740],[384,780],[914,411],[1440,900],[1920,1080],[768,1024],[1024,768],[2560,1080]];
for(let pass=0;pass<20;pass++){
 const [w,h]=reviewSizes[pass%10],fps=pass<10?30:60;
 let prev=entranceAt(0);
 for(let n=0;n<=Math.ceil(ARRIVAL_END*fps);n++){const time=n/fps,e=entranceAt(time),legs=arrivalLegsAt(time);assert.ok(e.door>=prev.door-1e-9&&e.walk>=prev.walk-1e-9);assert.ok(Math.min(legs.left.lift,legs.right.lift)<1e-8);prev=e;}
 for(let j=0;j<10;j++){
  const time=j/9*ARRIVAL_END,e=entranceAt(time),c=cameraAt(time,w,h),s=theatreAt(time,w,h),legs=arrivalLegsAt(time);
  assert.ok(e.door>=0&&e.door<=1); // 1 gate timing
  assert.ok(s.aperture>=0&&s.revealWidth>=s.aperture); // 2 physical clearance
  assert.ok(e.visible>=0&&e.visible<=1&&e.frontLight>=0&&e.frontLight<=1); // 3 lighting
  assert.ok(e.scale>=.81&&e.scale<=1); // 4 depth
  assert.ok(c.footY>=s.thresholdY-1e-7&&c.footY<=s.y+1e-7); // 5 grounding
  assert.ok(Math.abs(c.footY-c.centerY-(214-100.5)/249*c.height)<1e-7); // 6 sole anchor
  assert.ok(s.gateScale>0&&s.gateScale*340<=w*.92+1e-7); // 7 framing
  assert.ok(legs.left.lift>=0&&legs.right.lift>=0&&Math.min(legs.left.lift,legs.right.lift)<1e-8); // 8 steps
  assert.ok([legs.left,legs.right].every((leg,i)=>{const A=leg.hip*Math.PI/180,B=(leg.hip+leg.knee)*Math.PI/180,side=i===0?-1:1;return Math.abs(-20*Math.sin(A)-17*Math.sin(B)-(side*37*Math.sin(Math.PI/60)+side*leg.lift/5.2*1.9))<1e-6&&Math.abs(20*Math.cos(A)+17*Math.cos(B)-(37*Math.cos(Math.PI/60)-leg.lift))<1e-6;})); // 9 leg chain
  assert.ok(s.x===c.x&&s.horizon<=c.footY&&s.thresholdY<h); // 10 alignment
 }
 console.log('Entrance review '+(pass+1)+'/20: '+w+'x'+h+' at '+fps+'fps, 10 viewpoints x 10 samples.');
}
assert.ok(!readFileSync('src/HeroTheatre.tsx','utf8').includes('className="hero-door '),'No inherited sliding-door CSS');
assert.ok(!readFileSync('src/HeroTheatre.tsx','utf8').includes('className="hero-doorway '),'No inherited fade-out gate CSS');

// Post-change numerical review: ten viewports, ten criteria, sampled frame by frame.
const comicSizes=[[320,570],[360,640],[390,740],[384,780],[914,411],[1440,900],[1920,1080],[768,1024],[1024,768],[2560,1080]];
for(let pass=0;pass<10;pass++){
 const [w,h]=comicSizes[pass];let previous=Array.from({length:5},()=>0);
 for(let n=0;n<=Math.round(24*30);n++){
  const time=n/30;
  for(let i=0;i<5;i++){
   const f=comicPanelAt(time,i,w,h),mix= comicObjectMix(time,i);
   assert.ok(f.x-f.w/2>=-1&&f.x+f.w/2<=w+1); // 1 horizontal
   assert.ok(f.y-f.h/2>=-1&&f.y+f.h/2<=h+1); // 2 vertical
   assert.ok(f.opacity>=0&&f.opacity<=1&&mix>=0&&mix<=1); // 3 visibility
   assert.ok(mix+1e-8>=previous[i]);previous[i]=mix; // 4 monotonic collapse
   if(time<GAME_STARTS[i])assert.equal(f.opacity,0); // 5 no premature card
   if(time>=13.4)assert.equal(mix,1); // 6 physical prop complete
  }
  for(const side of [-1,1]){
   const j=armJointsAt(time,side,w,h),g=gatherAnglesAt(time,side);
   assert.ok(Math.abs(Math.hypot(j.ex-j.sx,j.ey-j.sy)-22)<1e-7); // 7 upper arm
   assert.ok(Math.abs(Math.hypot(j.wx-j.ex,j.wy-j.ey)-19)<1e-7); // 8 forearm
   assert.ok(!/NaN|Infinity/.test(fabricPath(j.sx,j.sy,j.ex,j.ey,j.wx,j.wy))); // 9 fabric path
   assert.ok(Number.isFinite(g.shoulder+g.elbow)&&! /NaN|Infinity/.test(filmHandPath(filmHandOpenAt(time,side),side))); // 10 gesture and hand
  }
 }
 const panels=Array.from({length:5},(_,i)=>comicPanelAt(11.7,i,w,h));const host=cameraAt(11.7,w,h);for(const p of panels)assert.ok(Math.abs(p.x-host.x)>=(p.w+host.height*.50)/2-1||Math.abs(p.y-host.headY)>=(p.h+host.height*.45)/2-1,'Comic panels keep the face clear');for(let i=0;i<5;i++){const f=panels[i];assert.ok(f.opacity>.98&&f.fullW>0&&f.fullH>0);for(let j=i+1;j<5;j++){const g=panels[j];assert.ok(Math.abs(f.x-g.x)>=(f.w+g.w)/2-1||Math.abs(f.y-g.y)>=(f.h+g.h)/2-1,'Comic panel overlap');}for(let n=0;n<=100;n++){const time=11.9+n*.016,v=visualPropAt(time,i,w,h),q=comicPanelAt(time,i,w,h);if(q.collapse<1)assert.ok(Math.hypot(v.x-q.x,v.y-q.y)<1e-7,'Token stays inside transforming panel');}}
 console.log('Comic and rig review '+(pass+1)+'/10 '+w+'x'+h);
}
const panelSrc=readFileSync('src/ComicGamePanel.tsx','utf8');assert.ok(panelSrc.includes('instructions')&&panelSrc.includes('comic-example'));
assert.ok(rig.includes('strain-features')&&rig.includes('filmSleeveAt(filmT'));

// Summoning and effort regression: 10 viewports, distinct comic silhouettes,
// rotated bounding boxes, actual hand origin, beam head/tail and foot IK.
for(const [w,h] of comicSizes){
 for(let n=0;n<=15;n++){
  const time=11.45+n*.03,host=cameraAt(time,w,h),panels=Array.from({length:5},(_,i)=>comicPanelAt(time,i,w,h));
  for(let i=0;i<5;i++){const p=panels[i];if(p.opacity<.9)continue;
   assert.ok(Math.abs(p.x-host.x)>=p.hw+host.height*.25-1||Math.abs(p.y-host.headY)>=p.hh+host.height*.225-1,'Rotated comic avoids face');
   for(let j=i+1;j<5;j++){const q=panels[j];if(q.opacity>.9)assert.ok(Math.abs(p.x-q.x)>=p.hw+q.hw-1||Math.abs(p.y-q.y)>=p.hh+q.hh-1,'Rotated comics do not overlap');}
  }
 }
 for(let i=0;i<5;i++){
  const at=GAME_STARTS[i];let previous=0;
  for(let n=0;n<=70;n++){
   const time=at-.26+n*.015,e=energyStrokeAt(time,i,w,h),p=comicPanelAt(time,i,w,h),origin=palmsAt(time,w,h)[i%2];
   assert.ok(Math.hypot(e.originX-origin.x,e.originY-origin.y)<1e-7,'Energy originates on palm');
   assert.ok(e.alpha>=0&&e.alpha<=1&&e.grow>=previous-1e-8&&e.tail>=0&&e.tail<=1);previous=e.grow;
   assert.ok(!/NaN|Infinity/.test(e.d));assert.ok(e.tail<=e.grow+1e-9,'Tail never overtakes the light head');if(time>=at+.05&&time<=at+.19)assert.ok(e.tail>0&&e.tail<e.grow,'Light follows the flying head without a fixed connection');if(time>=at+.18&&time<=at+.4)assert.ok(e.tail>0,'Light retracts before reaching final hold');
   assert.ok(p.x-p.hw>=-1&&p.x+p.hw<=w+1&&p.y-p.hh>=-1&&p.y+p.hh<=h+1,'Rotated card in frame');
   if(e.tail<1e-7)assert.ok(Math.hypot(e.startX-origin.x,e.startY-origin.y)<1e-7,'Beam begins at the hand before tail retracts');
   if(e.grow===1)assert.ok(Math.hypot(e.x-p.x,e.y-p.y)<1e-7,'Beam arrives at panel');
  }
  assert.equal(energyStrokeAt(at-.3,i,w,h).alpha,0);
  assert.equal(energyStrokeAt(at+.8,i,w,h).alpha,0);
 }
 for(let n=0;n<=2400;n++){
  const time=n/100,a=effortActingAt(time),p=filmBraceAt(time),pose=filmPoseAt(time,w,h);
  assert.ok(a.flush>=0&&a.flush<=.78&&Number.isFinite(pose.lean+pose.head));assert.ok(a.heatFront>=108&&a.heatFront<=249&&a.heat>=0&&a.heat<=1);
  if(time<15.25||time>=19){assert.equal(a.flush,0);assert.equal(a.strength,0);}
  const hip=p.hipL*Math.PI/180,knee=(p.hipL+p.kneeL)*Math.PI/180;
  assert.ok(Math.abs(20*Math.cos(hip)+17*Math.cos(knee)+p.lowering-37*Math.cos(Math.PI/60))<1e-7,'Feet stay planted while trembling');
 }
 assert.ok(effortActingAt(18.5).flush>effortActingAt(16).flush,'Progressive flush');
 const swings=Array.from({length:60},(_,n)=>filmPoseAt(18+n/100,w,h).shoulderL);
 assert.ok(Math.max(...swings)-Math.min(...swings)>4,'Visible effort tremor');
}

// The host keeps his effort face until the burst, reacts with surprise and never smiles during the fusion reveal.
for(const fps of [24,30,60,120]){for(let n=Math.ceil(19*fps);n<=24*fps;n++)assert.equal(hostFaceAt(n/fps),'surprise');}
assert.ok(rig.includes('data-surprise-composite="continuous"')&&rig.includes("faces/surprise.webp")&&rig.includes("'sulky','surprise','laugh'"));

// Tailored shoulder geometry: ten viewports, per-frame attachment and reach.
for(const [w,h] of comicSizes){
 for(let n=0;n<=720;n++){const time=n/30,pose=filmPoseAt(time,w,h);
  assert.ok(pose.shoulderXL>=49&&pose.shoulderXR<=111);
  assert.ok(pose.shoulderYL>=123&&pose.shoulderYL<=129&&pose.shoulderYR>=123&&pose.shoulderYR<=129);
  for(const side of [-1,1]){
   const s=filmSleeveAt(time,side,w,h),j=armJointsAt(time,side,w,h);
   assert.ok(s.rootX>=59&&s.rootX<=101&&s.rootY>=121&&s.rootY<=128,'Sleeve rooted inside chest');
   assert.ok(!/NaN|Infinity/.test(s.shoulder+s.main));
   assert.ok(s.shoulder.endsWith(s.joinX+' '+s.joinY)&&s.main.startsWith('M'+s.joinX+' '+s.joinY+' '),'Shoulder and sleeve share a joint');
   assert.equal(s.wx,j.wx);assert.equal(s.wy,j.wy);
  }
 }
}
assert.ok(rig.includes('data-film-shoulder={k}')&&rig.includes('data-film-sleeve-main={k}'));
assert.ok(readFileSync('src/App.tsx','utf8').includes("lobbyState==='ready'&&!adminToken?'wink':'neutral'"));

// Regression: the red tint is one feathered, upward-moving gradient, never cheek stickers.
assert.ok(rig.includes('data-effort-heat-gradient="true"')&&rig.includes("uid+'heat-skin'")&&rig.includes("mixBlendMode:'multiply'")&&!rig.includes("uid+'effort-blush'"));
for(const fps of [15,20,24,25,30,40,50,60,90,120]){
 let prior=249,previous=0;
 for(let n=0;n<=24*fps;n++){
  const t=n/fps,a=effortActingAt(t),light=openingLightAt(t);
  assert.ok(Object.values(light).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert.ok(a.heatFront<=prior+1e-8);prior=a.heatFront;
  if(t>=15.25&&t<=18.8){assert.ok(a.flush+1e-8>=previous);previous=a.flush;}
  if(t<15.25||t>=19)assert.equal(a.flush,0);
 }
 assert.ok(effortActingAt(16).heatFront>effortActingAt(18.5).heatFront);
 assert.equal(openingLightAt(0).entrance,0);assert.ok(openingLightAt(2).entrance>.9);assert.ok(openingLightAt(4.6).portrait>.9);
 assert.ok(openingLightAt(13.4).orbit>.9);assert.ok(openingLightAt(18.4).gather>.9);assert.ok(openingLightAt(19.3).after>.9);assert.ok(openingLightAt(21).titleGlow>.9);
}
console.log('Opening lighting and progressive upward facial heat: ten frame rates passed.');

// One breath, before effort, bounded continuous movement and original leg/face timing.
for(const fps of [24,30,60,120]){let last=0,peaks=0,rising=false;for(let n=0;n<=24*fps;n++){const t=n/fps,q=breathAt(t);assert.ok(q.inhale>=0&&q.inhale<=1&&q.exhale>=0&&q.exhale<=1);assert.ok(Math.abs(q.shoulder)<=2.1+1e-8&&Math.abs(q.headY)<=4.2+1e-8);if(t<BREATH_START||t>=BREATH_END)assert.deepEqual(q,{inhale:0,exhale:0,shoulder:0,headY:0});if(q.exhale>last+1e-8&&!rising){rising=true;peaks++;}if(q.exhale<last-1e-8)rising=false;last=q.exhale;if(t>=BREATH_START&&t<BREATH_END){assert.equal(hostFaceAt(t),'calm');assert.equal(filmBraceAt(t).lowering,0);assert.equal(effortActingAt(t).flush,0);}}assert.equal(peaks,1);}
assert.equal(breathAt(BREATH_EXHALE).inhale,1);assert.ok(breathAt(BREATH_EXHALE+.27).exhale>.99);assert.ok(BREATH_END<EFFORT_START);assert.equal(hostFaceAt(EFFORT_START),'effort');console.log('Single pre-effort breath: face continuity, shoulder motion and unchanged effort timing passed.');

// Face-local mouth and air are derived from one breath; sample across display rates.
for(const fps of [24,30,60,90,120]){let peaks=0,rising=false,last=0;for(let i=0;i<=24*fps;i++){const t=i/fps,q=breathVisualAt(t);assert.ok(Object.values(q).every(x=>Number.isFinite(x)&&x>=0&&x<=1));if(t<BREATH_EXHALE-.055||t>=BREATH_END){assert.ok(q.mouth<1e-9&&q.air<1e-9);}if(t<BREATH_EXHALE)assert.equal(q.air,0);if(q.air>last+1e-9&&!rising){peaks++;rising=true;}if(q.air<last-1e-9)rising=false;last=q.air;}assert.equal(peaks,1);}
assert.ok(breathVisualAt(BREATH_EXHALE+.2).mouth>.99&&breathVisualAt(BREATH_EXHALE+.2).air>.99);assert.equal(breathVisualAt(EFFORT_START).mouth,0);assert.equal(breathVisualAt(EFFORT_START).air,0);assert.ok(rig.includes('data-pressed-mouth="true"')&&rig.includes('data-exhale-mouth="true"')&&rig.includes('data-breath-air="true"')&&rig.includes('data-breath-cloud={k}'));console.log('Pressed lips, pursed exhale and one mouth-local comic puff passed.');

// Body-only lighting: 10 sampling rates, no flash before or after exertion.
for(const fps of [15,20,24,25,30,40,50,60,90,120]){let previous=0;for(let n=0;n<=24*fps;n++){const time=n/fps,light=bodyRadianceAt(time);assert.ok(Number.isFinite(light)&&light>=0&&light<=1);if(time<=EFFORT_START||time>=BURST_AT)assert.equal(light,0);if(time>=EFFORT_START&&time<=18.55)assert.ok(light>=previous-1e-8);previous=light;}assert.ok(bodyRadianceAt(16)<bodyRadianceAt(17.5)&&bodyRadianceAt(17.5)<bodyRadianceAt(18.55));assert.ok(bodyRadianceAt(18.55)>.95);assert.equal(bodyRadianceAt(BURST_AT),0);}
console.log('Body radiance checked at 10 film sampling rates: smooth buildup, bounded intensity and clean fusion handoff.');

assert.ok(GAME_STARTS[0]-SUMMON_PREP_START>=.9,'A deliberate closed-eye preparation precedes the first summon');assert.equal(hostFaceAt(SUMMON_NEUTRAL_START-.001),'smile');assert.equal(hostFaceAt(SUMMON_NEUTRAL_START),'neutral');assert.equal(hostFaceAt(SUMMON_PREP_START-.001),'neutral');assert.ok(Math.abs((SUMMON_PREP_START-SUMMON_NEUTRAL_START)/EDIT_RATE-1)<1e-9,'Neutral pose holds for one real playback second');assert.equal(hostFaceAt(SUMMON_PREP_START),'calm');assert.ok(bodyRadianceAt(16)>.60,'Body radiance is clearly established early in effort');

console.log('Greeting, neutral one-second pause and early eye closure verified without shifting the existing summon or effort cues.');

// The audience must sit below the stage in landscape, including raised cheering hands.
// Conservative silhouette envelope includes head, hand motion, figure jitter and stroke.
for(const [w,h] of [[412,412],[668,375],[914,411],[1024,768],[1440,900],[1920,1080],[2560,1080],[3440,1440]]){
 const rows=audienceRows(w,h),front=Math.min(...rows.map(row=>row.y-row.scale*1.75));
 for(let n=0;n<=310;n++){const t=n/100,stage=theatreAt(t,w,h),cam=cameraAt(t,w,h);
  assert.ok(front>=stage.y+stage.size*.19+h*.012,`Audience overlaps stage at ${w}x${h}, t=${t}: ${front} vs ${stage.y+stage.size*.19}`);
  assert.ok(cam.footY<front,'Host shoes remain above the cheering audience');
 }
 assert.ok(front<h*.84&&rows.at(-1).y>h*.90,'Audience remains visible in the foreground');
}
// The audience is foreground only and never changes the established entrance cues.
for(const [w,h] of [[320,570],[360,640],[390,740],[384,780],[914,411],[1440,900],[1920,1080],[768,1024],[1024,768],[2560,1080]]){const rows=audienceRows(w,h);assert.equal(rows.length,9);for(let i=0;i<rows.length;i++){const row=rows[i];assert.ok(row.count*row.spacing>=w&&row.count<=75);assert.ok(row.y-row.scale*1.45>=h*.48);if(i)assert.ok(row.scale>rows[i-1].scale&&row.y>rows[i-1].y);}for(let n=0;n<=2400;n++){const time=n/100,a=audienceAt(time);assert.ok(a.opacity>=0&&a.opacity<=1&&a.shift>=0&&a.shift<=.66+1e-9);if(time<PORTRAIT_PUSH_END)assert.equal(a.opacity,1);if(time>=PORTRAIT_PUSH_END)assert.equal(a.opacity,0);assert.ok(a.scale>=1&&a.scale<=1.25);if(time<=PORTRAIT_PUSH_START){assert.equal(a.shift,0);assert.equal(a.scale,1);}assert.ok(a.cheer>=0&&a.cheer<=1);if(time<=1.42||time>=4.26)assert.equal(a.cheer,0);}}
console.log('Audience foreground: 10 viewport sizes, nine perspective rows, bounded visibility and clean entrance handoff.');

assert.ok(audienceAt(2.4).cheer>.95&&audienceAt(3.1).opacity===1,'Audience cheers while the host walks');assert.ok(audienceAt(4).opacity===1&&audienceAt(PORTRAIT_PUSH_END).opacity===0,'Audience remains opaque until it exits the shot');
for(const [w,h] of [[320,570],[914,411],[1440,900],[2560,1080]]){const u=Math.min(w,h);for(let n=0;n<=100;n++){const time=PORTRAIT_PUSH_START+(PORTRAIT_PUSH_END-PORTRAIT_PUSH_START)*n/100,a=audienceAt(time),cam=cameraAt(time,w,h);const startHeight=w/h>=1?.53:.74;assert.ok(Math.abs((cam.height/u-startHeight)/(1.43-startHeight)-(a.scale-1)/.25)<1e-8,'Audience and camera share zoom progress');}const a=audienceAt(PORTRAIT_PUSH_END);assert.ok(audienceRows(w,h).every(row=>h+(row.y-h-row.scale*1.45)*a.scale+a.shift*u>h),'All audience heads leave the viewport before hiding');}
let peaks=0,above=false;for(let n=1500;n<=2200;n++){const value=burstAt(n/100).flash;if(value>.5&&!above)peaks++;above=value>.5;}assert.equal(peaks,1,'Only one fusion exposure');

// The climax is one film, never the legacy welcome animation or a clearing transparent canvas.
const welcomeFilm=readFileSync('src/WelcomeStage.tsx','utf8'),welcomeStyles=readFileSync('src/welcome-cinematic.css','utf8'),openingStyles=readFileSync('src/hero-opening.css','utf8'),atmosphereFilm=readFileSync('src/HeroAtmosphere.tsx','utf8');
assert.ok(welcomeFilm.includes('{!playing&&<StageLights/>}')&&welcomeStyles.includes('.cinema-stage.cinema-playing>.welcome-composition *')&&welcomeStyles.includes('animation:none!important;transition:none!important}'),'Legacy stage lights do not run under the film');
assert.ok(openingStyles.includes('hero-world,.hero-opening .hero-arena{filter:none}')&&openingStyles.includes('hero-energy-strokes{mix-blend-mode:normal}'),'No backdrop-dependent blending');
assert.ok(!atmosphereFilm.includes('clearRect(')&&atmosphereFilm.includes('ref={fusion}'),'Climax has no full-screen canvas clear');

// Restore local spectacle without restoring backdrop-dependent compositing.
assert.ok(atmosphereFilm.includes('length:48')&&atmosphereFilm.includes('ref={stream}')&&atmosphereFilm.includes('burst.afterglow*.82'),'Visible charge particles, convergence streaks and expanding burst');
assert.ok(openingStyles.includes('var(--body-light,0)*.96')&&openingStyles.includes('opacity:var(--title-rays,0)')&&openingStyles.includes('opacity:var(--title-stars,0)'),'Body radiance and title decorations restored');
assert.ok(openingStyles.includes('hero-impact-glow,.hero-opening .hero-speed-lines,.hero-opening .hero-accent{display:none}')&&openingStyles.includes('hero-world,.hero-opening .hero-arena{filter:none}'),'No return of full-screen overlay conflict');

for(const [w,h] of comicSizes)for(let i=0;i<GAME_COUNT;i++)for(let n=0;n<=100;n++){const time=11.7+n*.02,q=propAt(time,i,w,h),panel=comicPanelAt(time,i,w,h,q),v=visualPropAt(time,i,w,h,q,panel);assert.deepEqual(panel,comicPanelAt(time,i,w,h));assert.deepEqual(v,visualPropAt(time,i,w,h));assert.equal(panel.objectMix,comicObjectMix(time,i));assert.deepEqual(energyStrokeAt(time,i,w,h,panel),energyStrokeAt(time,i,w,h));}

// Cinematic polish: identical projected hands with a reused pose/camera, stable title and intact effects.
for(const [w,h] of comicSizes)for(let n=0;n<=240;n++){const time=n/10,p=filmPoseAt(time,w,h),cam=cameraAt(time,w,h),hands=palmsAt(time,w,h);for(const side of [-1,1]){const j=armJointsAt(time,side,w,h,p),old=armJointsAt(time,side,w,h),angle=(j.a+j.b)*Math.PI/180,x=j.wx-9*Math.sin(angle),y=j.wy+9*Math.cos(angle);assert.deepEqual(j,old);assert.deepEqual(projectJoint(time,x,y,w,h,p,cam),projectJoint(time,x,y,w,h));assert.deepEqual(hands[side===-1?0:1],projectJoint(time,x,y,w,h));}const tt=titleAt(time);assert.ok(tt.scale>=.985&&tt.scale<=1.16);}
assert.ok(readFileSync('src/HeroOpening.tsx','utf8').includes('t===lastPaint&&viewW===W&&viewH===H'));
console.log('Cinematic polish regression: shared hand projection, bounded title motion and duplicate-frame guard.');

for(const fps of [15,20,24,25,30,40,50,60,90,120])for(let n=0;n<=24*fps;n++){const time=n/fps,arcs=electricAt(time);assert.equal(arcs.length,ELECTRIC_ARC_COUNT);assert.ok(arcs.every(x=>x.opacity>=0&&x.opacity<=1&&x.light>=0&&x.light<=1&&Number.isFinite(x.angle)));if(time<15.25||time>=19)assert.ok(arcs.every(x=>x.opacity===0));assert.ok(arcs.filter(x=>x.opacity>.01).length<=6);}
for(const [w,h] of comicSizes)for(let i=0;i<GAME_COUNT;i++){const e=energyStrokeAt(GAME_STARTS[i]+.26,i,w,h);const oldTail=.36/.48,old=e.grow-oldTail*oldTail*(3-2*oldTail);assert.ok(e.grow-e.tail>=old*1.99,'Summon streak has twice the former visible path span at launch');}
assert.ok(!readFileSync('src/HeroOpening.tsx','utf8').includes('q.z>0&&t>11.5'));

const {makeIntroEffects,crowdCrescendo}=await import('./intro-local-effects.mjs');const crowdFixture=rate=>Float32Array.from({length:rate*12*2},(_,i)=>{const t=Math.floor(i/2)/rate;return Math.sin(i*1.731)*(t>=2&&t<5?.75:.05);});const introTestMix=rate=>{const local=makeIntroEffects(rate,EDIT_RATE,ELECTRIC_STARTS),{audio}=crowdCrescendo(crowdFixture(rate),rate,EDIT_RATE);for(let i=0;i<local.length;i++)local[i]+=audio[i];return local;};for(const rate of [8000,16000,32000,48000]){const fx=introTestMix(rate);let peak=0,charge=0,crowd=0;for(let i=0;i<fx.length;i++){const time=i/(rate*2),film=time*EDIT_RATE;peak=Math.max(peak,Math.abs(fx[i]));assert.ok(Number.isFinite(fx[i]));if(film<1.42||film>=19||(film>=4.26&&film<15.25))assert.equal(fx[i],0);if(film>16&&film<18.7)charge+=fx[i]*fx[i];if(film>1.8&&film<3.4)crowd+=fx[i]*fx[i];}assert.ok(peak<=.521&&charge>1&&crowd>1);}

assert.ok(readFileSync('src/HeroAtmosphere.tsx','utf8').includes('data-electric-aura')&&readFileSync('src/HeroAtmosphere.tsx','utf8').includes("actor.centerY")&&readFileSync('src/HeroAtmosphere.tsx','utf8').includes('shape.branches'),'Electrical arcs follow the host, not the background');

// Compositor regression: fixed layout boxes, transformed presentation sizes and safe stroke endpoints.
const stableOpening=readFileSync('src/HeroOpening.tsx','utf8'),stableStyles=readFileSync('src/hero-opening.css','utf8');
assert.ok(stableOpening.includes('f.w/baseW')&&stableOpening.includes('draw.size/propBase')&&stableOpening.includes('const propBase=120')&&stableOpening.includes('className="hero-token"')&&!stableOpening.includes('p.style.transform=')&&!stableOpening.includes('comic.style.width=f.w'));
assert.ok(stableOpening.includes('Math.hypot(e.x-e.startX,e.y-e.startY)>.1')&&stableStyles.includes('energy-tip-core{filter:none}'));
assert.ok(stableStyles.includes('display:none;visibility:hidden;will-change:auto'));

// Collection remains on one renderer, preserves token geometry and paints local trails directly.
assert.ok(stableOpening.includes('data-hero-renderer="svg"')&&!stableOpening.includes('<HeroObjectCinema'));
assert.ok(stableStyles.includes('.hero-opening .hero-trails{filter:none}')&&stableOpening.includes('width*3.2'));
for(const [w,h] of comicSizes)for(let i=0;i<GAME_COUNT;i++){let prev=visualPropAt(13.4,i,w,h);for(let n=1;n<=672;n++){const time=13.4+n/120,p=visualPropAt(time,i,w,h),q=propAt(time,i,w,h);assert.deepEqual(p,q);assert.ok(Number.isFinite(p.x+p.y+p.size+p.opacity)&&p.opacity>=0&&p.opacity<=1);assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<Math.min(w,h)*.12,'No large collection position jumps');prev=p;}}

// Single persistent SVG token layer and low-cost updates. Existing numerical and browser assertions remain enabled.
assert.ok(stableOpening.includes('className="hero-token"')&&!stableOpening.includes('className="hero-prop"')&&stableOpening.includes("p.setAttribute('transform'")&&stableOpening.includes("p.setAttribute('opacity'"));
assert.ok(stableOpening.includes("p.dataset.collectionDone='true'")&&stableOpening.includes('t<13.4&&beam&&cached'));
assert.ok(atmosphereFilm.includes('t===lastT&&w===lastW&&h===lastH')&&atmosphereFilm.includes('if(gather>0)dots?.forEach'));

// Preserve the previous overhead ring geometry and timing exactly (CSS border centerline).
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let n=0;n<=24*120;n++){const t=n/120,c=crownAt(t,w,h,false),out=Math.max(titleAt(t).lead,ease((t-BURST_AT-.12)/.30)),r=orbitRingAt(t,c,out),legacy=ease((t-12)/1.4)*(1-ease((t-17.1)/1.7))*.65*(1-out)*ease((t-12)/1.4)*(1-ease((t-17.1)/1.85));assert.equal(r.cx,c.x);assert.equal(r.cy,c.y);assert.ok(Math.abs(r.rx-(c.radius-.5))<1e-9&&Math.abs(r.ry-(c.ry-.5))<1e-9);assert.ok(Math.abs(r.opacity-legacy)<1e-12);assert.ok(Number.isFinite(r.cx+r.cy+r.rx+r.ry+r.opacity)&&r.opacity>=0&&r.opacity<=1);}
assert.ok(stableOpening.includes('className="hero-rings"')&&stableOpening.includes('stroke="#a6b8d28c"')&&stableStyles.includes('shape-rendering:geometricPrecision'));

// Portrait row geometry remains exact; landscape uses coherent lower foreground perspective.
for(const [w,h] of [[320,570],[360,640],[390,740],[384,780],[914,411],[1440,900],[1920,1080],[768,1024],[1024,768],[2560,1080]]){const u=Math.min(w,h),rows=audienceRows(w,h),depths=[.294,.258,.221,.184,.147,.110,.073,.034,-.005];const wide=ease((w/h-.80)/.20),depth=1-.40*wide,offset=AUDIENCE_STAGE_OFFSET+(.035-AUDIENCE_STAGE_OFFSET)*wide;for(let i=0;i<9;i++){assert.ok(Math.abs(rows[i].y-(h-u*(depths[i]*depth+offset)))<1e-8,'Audience rows follow a shared perspective');assert.ok(Math.abs(rows[i].scale-u*[.029,.034,.040,.047,.055,.065,.079,.103,.135][i]*(1-.25*wide))<1e-8,'Audience proportions stay uniform');}}

// Shared frame renderer and local overlap compensation preserve authored paths and cues.
const testRing={cx:100,cy:100,rx:80,ry:20,opacity:.65};const top=[{x:90,y:80},{x:100,y:80},{x:110,y:80}],far=[{x:90,y:20},{x:100,y:20},{x:110,y:20}],bottom=[{x:90,y:120},{x:100,y:120},{x:110,y:120}];
assert.equal(overheadLineAlpha(.4,testRing,far,2),.4);assert.equal(overheadLineAlpha(.4,testRing,bottom,2),.4);assert.equal(overheadLineAlpha(.4,{...testRing,opacity:0},top,2),.4);assert.ok(overheadLineAlpha(.4,testRing,top,2)<.4&&overheadLineAlpha(.4,testRing,top,2)>.3);
for(let n=0;n<200;n++){const p=top.map(p=>({...p,y:p.y+n/100})),q=top.map(p=>({...p,y:p.y+(n+1)/100})),a=overheadLineAlpha(.4,testRing,p,2),b=overheadLineAlpha(.4,testRing,q,2);assert.ok(Math.abs(a-b)<.01&&a>=0&&a<=.4,'No discontinuous overlap alpha');}
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]])for(let i=0;i<GAME_COUNT;i++){let previous=null;for(let n=13*120;n<=19*120;n++){const t=n/120,u=Math.min(w,h),ring=orbitRingAt(t,crownAt(t,w,h,false),0),draw=visualPropAt(t,i,w,h),old=visualPropAt(t-.44,i,w,h),mid={x:(old.x+draw.x)/2,y:(old.y+draw.y)/2-u*.035},raw=draw.opacity*(.55*gameCueAt(t,i).hit+.24*ease((t-12)/.9)*(1-ease((t-17.1)/.7))+.6*ease((t-17.1)/.4))*(1-ease((t-18.5)/.7)),alpha=overheadLineAlpha(raw,ring,[old,mid,draw],Math.max(1,u*.0045));assert.ok(Number.isFinite(alpha)&&alpha>=0&&alpha<=raw+1e-9);if(previous!==null)assert.ok(Math.abs(alpha-previous)<.15,'Bounded frame-to-frame trail change');previous=alpha;}}
assert.ok(!atmosphereFilm.includes('requestAnimationFrame')&&atmosphereFilm.includes('return registerFrame(render)')&&stableOpening.includes('atmosphereFrame.current?.(t,W,H,ring)'));
assert.ok(stableOpening.includes('overheadLineAlpha(opacity,ring,points,width)')&&atmosphereFilm.includes('overheadLineAlpha(alpha,ring,[q,c1,c2,{x,y}],width)'));

// Electrical geometry, density, luminosity and single-frame renderer regression.
assert.equal(ELECTRIC_STARTS.length,10);assert.ok(ELECTRIC_STARTS.at(-1)+ELECTRIC_DURATION<BURST_AT);const gaps=ELECTRIC_STARTS.slice(1).map((s,i)=>s-ELECTRIC_STARTS[i]);assert.ok(gaps.slice(-3).every(g=>g<gaps[0]*.5));
const shapes=Array.from({length:ELECTRIC_ARC_COUNT},(_,i)=>electricGeometry(i));assert.equal(new Set(shapes.map(s=>s.main)).size,shapes.length);for(const shape of shapes){assert.ok(shape.main.split('L').length>=8&&shape.branches.split('M').length===3);assert.ok(Math.abs(shape.x)<.55&&Math.abs(shape.y)<.4&&shape.width>0&&shape.width<=.0141);assert.deepEqual(shape,electricGeometry(shape.id));}
assert.ok(electricAt(ELECTRIC_STARTS.at(-1)+.09)[ELECTRIC_STARTS.length-1].light>electricAt(ELECTRIC_STARTS[0]+.09)[0].light*2);
const theatreFilm=readFileSync('src/HeroTheatre.tsx','utf8');assert.ok(!theatreFilm.includes('requestAnimationFrame')&&stableOpening.includes('theatreFrame.current?.(t,W,H)')&&stableOpening.includes('characterFrame.current?.(now,W,H)'));
assert.ok(rig.includes('registerFilmFrame?.')&&stableOpening.includes('filmTime.current=t;theatreFrame.current'));

// The new vector camera uses exactly the original 110% world origin and translation.
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900],[2560,1080]])for(let n=0;n<=24*120;n++){const t=n/120,cam=cameraAt(t,w,h),a=arenaCameraAt(cam,w,h);assert.ok(Math.abs(a.x-w*.5)<1e-9&&Math.abs(a.y-(-h*.05+h*1.1*.53))<1e-9&&Math.abs(a.dy-(cam.bg-1)*h*.09)<1e-9);assert.ok(a.svgTransform.includes('rotate('+(-cam.roll)+')')&&a.cssTransform.includes('scale('+cam.bg+')'));}

assert.equal(ELECTRIC_ARC_COUNT,30);assert.equal(electricAt(ELECTRIC_STARTS[0]+.09).filter(a=>a.opacity>.01).length,1);assert.ok(electricAt(ELECTRIC_STARTS.at(-1)+.09).filter(a=>a.opacity>.01).length>=3);
for(const shape of shapes){assert.ok(Math.abs(shape.x)<.35&&shape.reach<=.251);const coords=shape.main.match(/-?\d+(?:\.\d+)?/g).map(Number);for(let i=0;i<coords.length;i+=2)assert.ok(Math.abs(coords[i])<.51&&Math.abs(coords[i+1])<.43);}

assert.ok(stableOpening.includes('className="hero-arena-surface"')&&stableOpening.includes('arenaCamera.current?.setAttribute')&&stableStyles.includes('hero-opening .hero-arena-surface{position:absolute;inset:0')&&stableStyles.includes('--matte-height:2.5cqh'));

for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900],[2560,1080]])for(let n=0;n<=24*120;n++){const t=n/120,a=audienceAt(t),g=audienceCameraAt(t,w,h);assert.ok(Math.abs(g.shift-a.shift*Math.min(w,h))<1e-10&&g.scale===a.scale);assert.equal(g.transform,'translate(0 '+g.shift+') translate('+(w/2)+' '+h+') scale('+a.scale+') translate('+(-w/2)+' '+(-h)+')');}
assert.ok(Math.abs(1-ease((4.65-3.1)/1.55))<1e-10,'Gate light zero before retirement');

assert.ok(readFileSync('src/HeroAudience.tsx','utf8').includes('data-audience-camera')&&stableOpening.includes('audienceCameraAt(t,W,H).transform')&&!stableStyles.includes('translate3d(0,var(--audience-shift'));
assert.ok(stableOpening.includes("w.dataset.lightRetired='true'")&&stableStyles.includes('[data-light-retired="true"]{display:none;will-change:auto}'));

// Decorative title brightness is decoupled from the original text/audio cue.
for(const fps of [15,20,24,25,30,40,50,60,90,120]){let prev=titleLightAt(18);for(let i=1;i<=6*fps;i++){const q=titleLightAt(18+i/fps);for(const f of ['rays','stars','ringAlpha','ringProgress','sweep','sheen'])assert.ok(Number.isFinite(q[f])&&q[f]>=0&&q[f]<=1);for(const f of ['rays','stars','ringAlpha','sheen'])assert.ok(Math.abs(q[f]-prev[f])<=.24,'Bounded decorative brightness change');prev=q;}}
assert.equal(titleLightAt(20.2).ringAlpha,0);assert.equal(titleLightAt(20.2).rays,0);assert.equal(titleLightAt(20.31).stars,0);assert.equal(titleLightAt(21.35).ringAlpha,0);assert.ok(titleLightAt(21.3).stars>.719&&titleLightAt(20.82).rays>.499);assert.equal(titleLightAt(24).sheen,0);

assert.ok(stableOpening.includes('titleLightAt(t)')&&stableOpening.includes("'--title-rays'")&&atmosphereFilm.includes('String(light.ringAlpha)')&&stableStyles.includes('opacity:var(--title-rays,0)')&&stableStyles.includes('opacity:var(--title-stars,0)'));

// Only the approved continuous crowd source may enter the audience layer.
assert.ok(mixer.includes('crowd-cheering-198411.mp3')&&mixer.includes('crowdCrescendo(originalCrowd')&&!mixer.includes('recordedApplause')&&!mixer.includes('crowdSources')&&!mixer.includes('clapping-hurray')&&!mixer.includes('applause_fireworks.mp3'));
const {mixIntroCrowd}=await import('./intro-local-effects.mjs');
for(let pass=0;pass<10;pass++){
 const rate=[8000,16000,32000,48000][pass%4],fx=introTestMix(rate),bus=Float32Array.from({length:fx.length},(_,i)=>.16*Math.sin(i*.053)+.04*Math.sin(i*.087)),before=bus.slice();
 const m=mixIntroCrowd(bus,fx,rate,EDIT_RATE);
 assert.equal(m.recordings,0);assert.ok(m.addedRms>.075&&m.addedRms>m.backingRms&&m.peak<=.93);assert.equal(m.start,1.065);assert.ok(m.end>3&&m.end<3.3);
 for(let i=0;i<bus.length;i++){assert.ok(Number.isFinite(bus[i]));const t=Math.floor(i/2)/rate*EDIT_RATE;if(t<1.42||t>=4.26)assert.equal(bus[i],Math.fround(before[i]+fx[i]));}
 console.log('Opening crowd regression '+(pass+1)+'/10: continuous crowd crescendo, timing, bounded peaks and untouched later mix');
}
