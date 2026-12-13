import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const {cameraAt,propAt,conductorAt,shotAt}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/HeroBlocking.ts','utf8'))).toString('base64'));
for(const [w,h] of [[320,570],[390,740],[914,411],[1440,900]]){
 let prev=null;
 for(let n=0;n<=2400;n++){
  const t=n/100,c=cameraAt(t,w,h);assert.ok(c.headY>h*.25&&c.headY<h*.70);
  if(prev)assert.ok(Math.abs(c.height-prev.height)<Math.min(w,h)*.04,'camera size continuity');
  prev=c;
  for(let i=0;i<6;i++){const p=propAt(t,i,w,h);assert.ok(Number.isFinite(p.x+p.y+p.size));assert.ok(p.x-p.size/2>=-2&&p.x+p.size/2<=w+2,'prop horizontally inside frame');assert.ok(p.y-p.size/2>=-2&&p.y+p.size/2<=h+2,'prop vertically inside frame');if(t<7.6)assert.equal(p.opacity,0);}
  if(t>=8&&t<19)assert.ok(conductorAt(t).lift>.95,'arms raised while objects orbit');
 }
}
assert.equal(shotAt(20.2),'title');assert.equal(conductorAt(20.2).lift,0);
console.log('Hero blocking: 4 viewport sizes, 24s sampled at 100Hz, continuous camera, safe prop bounds, synchronized conducting.');
