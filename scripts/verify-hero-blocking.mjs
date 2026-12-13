import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const {cameraAt,propAt,conductorAt,crownAt,palmsAt,shotAt,beatAt,comicAt,filmPoseAt,STORY_BEATS,EDIT_RATE}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/HeroBlocking.ts','utf8'))).toString('base64'));
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]]){
 let prev=null;
 for(let n=0;n<=2400;n++){
  const t=n/100,c=cameraAt(t,w,h);assert.ok(c.headY>h*.25&&c.headY<h*.70);
  if(prev)assert.ok(Math.abs(c.height-prev.height)<Math.min(w,h)*.04,'camera size continuity');
  prev=c;
  for(let i=0;i<6;i++){const p=propAt(t,i,w,h);assert.ok(Number.isFinite(p.x+p.y+p.size));assert.ok(p.x-p.size/2>=-2&&p.x+p.size/2<=w+2,'prop horizontally inside frame');assert.ok(p.y-p.size/2>=-2&&p.y+p.size/2<=h+2,'prop vertically inside frame');if(t<7.65)assert.equal(p.opacity,0);if(t>=12.5&&t<=17.5){const hands=palmsAt(t,w,h);assert.ok(p.y+p.size/2<Math.min(...hands.map(p=>p.y)),'entire object above both palms');assert.ok(p.y+p.size/2<c.headY-Math.min(w,h)*.04,'object above face');}}
  if(t>=12.5&&t<=17.5){const ring=crownAt(t,w,h);assert.ok(ring.y<Math.min(...ring.palms.map(p=>p.y)),'orbital plane above hands');}
  if(t>=8&&t<19)assert.ok(conductorAt(t).lift>.95,'arms raised while objects orbit');
 }
}
assert.equal(24/EDIT_RATE,18);assert.equal(STORY_BEATS.length,14);for(let i=0;i<STORY_BEATS.length;i++){const [t,id]=STORY_BEATS[i];assert.equal(beatAt(t),id);if(i)assert.ok(t-STORY_BEATS[i-1][0]<=3);}for(let t=0;t<7;t+=.01){const p=filmPoseAt(t);assert.equal(p.walk,0);assert.equal(p.y,0);}for(const [t,i] of [[7.9,0],[9.3,1],[10.7,2]])assert.equal(comicAt(t).index,i);assert.equal(comicAt(12).index,-1);
assert.equal(shotAt(20.2),'title');assert.equal(conductorAt(20.2).lift,0);
console.log('Hero blocking: 4 viewport sizes, 24s sampled at 100Hz, continuous camera, safe prop bounds, synchronized conducting and overhead orbit clearance.');
