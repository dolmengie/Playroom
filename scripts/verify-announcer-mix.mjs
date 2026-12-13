import assert from 'node:assert/strict';
import {mixAnnouncer} from './mix-announcer.mjs';
for(let pass=0;pass<10;pass++){
 const rate=8000,frames=rate*2,offset=.35,voiceFrames=rate;
 const backing=Float32Array.from({length:frames*2},(_,i)=>(.12+pass*.115)*Math.sin(i*.017)+.03*Math.sin(i*.083));
 const voice=Float32Array.from({length:voiceFrames*2},(_,i)=>.24*Math.sin(i*.034)*Math.sin(i*.0007)**2);
 const actual=backing.slice(),m=mixAnnouncer(actual,voice,rate,offset);
 assert.equal(m.ducking,false);assert.equal(m.voiceTargetRms,.39);assert.ok(m.addedRms>.035);
 let peak=0,changed=0;
 for(let i=0;i<actual.length;i++){peak=Math.max(peak,Math.abs(actual[i]));const original=Math.fround(backing[i]*m.backingNorm);if(i<Math.round(offset*rate)*2||i>=(Math.round(offset*rate)+voiceFrames)*2)assert.equal(actual[i],original,'Backing unchanged outside announcer');else if(Math.abs(actual[i]-original)>1e-5)changed++;}
 assert.ok(peak<=.985001);assert.ok(changed>1000);
 console.log('Announcer mix review '+(pass+1)+'/10: unchanged backing, stronger voice, safe peak');
}
