import assert from 'node:assert/strict';
import {mixAnnouncer,paceAnnouncer,ANNOUNCER_GAP,ANNOUNCER_BOOST} from './mix-announcer.mjs';
for(let pass=0;pass<10;pass++){
 const rate=8000,frames=rate*2,offset=.35,voiceFrames=rate;
 const backing=Float32Array.from({length:frames*2},(_,i)=>(.12+pass*.115)*Math.sin(i*.017)+.03*Math.sin(i*.083));
 const voice=Float32Array.from({length:voiceFrames*2},(_,i)=>.24*Math.sin(i*.034)*Math.sin(i*.0007)**2);
 const actual=backing.slice(),m=mixAnnouncer(actual,voice,rate,offset);
 assert.equal(m.ducking,false);assert.ok(Math.abs(m.voiceTargetRms-1.2636)<1e-9);assert.equal(m.requestedVoiceBoost,3.24);assert.ok(m.addedRms>.035);
 let peak=0,changed=0;
 for(let i=0;i<actual.length;i++){peak=Math.max(peak,Math.abs(actual[i]));const original=Math.fround(backing[i]*m.backingNorm);if(i<Math.round(offset*rate)*2||i>=(Math.round(offset*rate)+voiceFrames)*2)assert.equal(actual[i],original,'Backing unchanged outside announcer');else if(Math.abs(actual[i]-original)>1e-5)changed++;}
 assert.ok(peak<=.985001);assert.ok(changed>1000);
 console.log('Announcer mix review '+(pass+1)+'/10: unchanged backing, stronger voice, safe peak');
}

for(const rate of [8000,24000,32000,48000]){
 const source=new Float32Array(Math.round(rate*1.56)*2).fill(.1),paced=paceAnnouncer(source,rate),left=Math.round(.64*rate),right=Math.round(.70*rate),gap=Math.round(.3*rate);
 assert.equal(paced.length,source.length+(gap-(right-left))*2);assert.ok(paced.subarray(left*2,(left+gap)*2).every(v=>v===0));assert.equal(ANNOUNCER_GAP,.3);
 const voice=Float32Array.from({length:rate*2},(_,i)=>.1*Math.sin(i*.035));
 const a=new Float32Array(rate*4),b=a.slice();const old=mixAnnouncer(a,voice,rate,0,2.7),next=mixAnnouncer(b,voice,rate,0,ANNOUNCER_BOOST);
 assert.ok(next.voiceGain/old.voiceGain>1.19999);assert.ok(next.addedRms>old.addedRms);assert.equal(next.ducking,false);
}console.log('300 ms phrase gap and 20% requested voice gain verified at four sample rates.');
