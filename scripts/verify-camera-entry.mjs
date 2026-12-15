import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const {cameraForEntry,CameraEntryError}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/cameraEntry.ts','utf8'))).toString('base64'));
const make=(id='front')=>{const track={enabled:true,readyState:'live',stops:0,getSettings:()=>({deviceId:id,facingMode:'user'}),getCapabilities:()=>({}),stop(){this.stops++;this.readyState='ended';}};return {track,stream:{getVideoTracks:()=>[track],getTracks:()=>[track]}};};
const rejectIssue=issue=>e=>e instanceof CameraEntryError&&e.issue===issue;
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject};};
const tick=()=>new Promise(r=>setTimeout(r,0));
for(let pass=0;pass<10;pass++){
 // 1. Permission denial stays denied until the user actually changes it.
 const camera=make();let mode='denied',requests=0;
 const device={getUserMedia:async settings=>{requests++;assert.equal(settings.audio,false);if(mode==='denied')throw new DOMException('blocked','NotAllowedError');return camera.stream;}};
 await assert.rejects(cameraForEntry(device),rejectIssue('permission'));await tick();assert.equal(requests,1);
 await assert.rejects(cameraForEntry(device),rejectIssue('permission'));assert.equal(requests,2);
 // 2. A fresh request can succeed without reloading or recreating the room.
 mode='allowed';assert.equal(await cameraForEntry(device),camera.stream);assert.equal(requests,3);assert.equal(camera.track.enabled,false);
 // 3. Missing camera remains eligible; security/policy errors never become fallback.
 assert.equal(await cameraForEntry({getUserMedia:async()=>{throw new DOMException('missing','NotFoundError')}}),null);
 await assert.rejects(cameraForEntry({getUserMedia:async()=>{throw new DOMException('security','SecurityError')}}),rejectIssue('permission'));
 // 4. HTTPS and absent API preserve the existing distinction.
 assert.equal(await cameraForEntry(undefined),null);await assert.rejects(cameraForEntry(undefined,false),rejectIssue('secure'));
 // 5. Cancelled pending permission does not leave the UI locked.
 const ac=new AbortController(),pending=deferred(),late=make();
 const waiting=cameraForEntry({getUserMedia:()=>pending.promise},true,{signal:ac.signal});ac.abort();
 await assert.rejects(waiting,rejectIssue('cancelled'));pending.resolve(late.stream);await tick();assert.equal(late.track.stops,1);
 // 6. A browser prompt can hang; timeout releases entry and discards late streams.
 const slow=deferred(),late2=make();await assert.rejects(cameraForEntry({getUserMedia:()=>slow.promise},true,{timeoutMs:2}),rejectIssue('timeout'));
 slow.resolve(late2.stream);await tick();assert.equal(late2.track.stops,1);
 // 7. Already-cancelled attempt never starts the permission request.
 const aborted=new AbortController();aborted.abort();let calls=0;
 await assert.rejects(cameraForEntry({getUserMedia:async()=>{calls++;return make().stream;}},true,{signal:aborted.signal}),rejectIssue('cancelled'));assert.equal(calls,0);
 // 8. A slow optional front lens must not prevent joining with a working camera.
 const first=make(),wide=deferred(),lateWide=make('wide');
 const switched=await cameraForEntry({getUserMedia:c=>c.video.deviceId?wide.promise:Promise.resolve(first.stream),enumerateDevices:async()=>[{kind:'videoinput',deviceId:'wide',label:'Front ultra wide'}]},true,{optionalTimeoutMs:2});
 assert.equal(switched,first.stream);assert.equal(first.track.enabled,false);assert.equal(first.track.stops,0);wide.resolve(lateWide.stream);await tick();assert.equal(lateWide.track.stops,1);
 // 9. Cancel during optional device detection cleans the already opened stream.
 const detect=deferred(),opening=make(),abort2=new AbortController();
 const checking=cameraForEntry({getUserMedia:async()=>opening.stream,enumerateDevices:()=>detect.promise},true,{signal:abort2.signal});await tick();assert.equal(opening.track.enabled,false);abort2.abort();await assert.rejects(checking,rejectIssue('cancelled'));assert.equal(opening.track.stops,1);detect.resolve([]);
 // 10. Working lens replacement retains original privacy and cleans old track.
 const standard=make(),preferred=make('wide');
 assert.equal(await cameraForEntry({getUserMedia:async c=>c.video.deviceId?preferred.stream:standard.stream,enumerateDevices:async()=>[{kind:'videoinput',deviceId:'wide',label:'Front ultra wide'}]}),preferred.stream);
 assert.equal(standard.track.stops,1);assert.equal(preferred.track.enabled,false);assert.equal(preferred.track.stops,0);
 console.log('Camera recovery audit '+(pass+1)+'/10: 10 permission, retry, timeout, cancellation, privacy and missing-camera perspectives passed.');
}
console.log('100 camera recovery scenario checks passed.');
