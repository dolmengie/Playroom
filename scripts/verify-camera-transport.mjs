import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync(p,'utf8'))).toString('base64'));
const {EarlyCandidates,INITIAL_CONNECT_MS,retryDelay,camConstraints,configureSender}=await load('src/cameraTransport.ts');
assert.equal(INITIAL_CONNECT_MS,10000);
assert.deepEqual([0,1,2,3,4,20].map(retryDelay),[1000,2000,4000,8000,8000,8000]);
const q=new EarlyCandidates(),c={candidate:'example'};
q.add('p','1',c,0);q.add('p','2',{candidate:'new'},1);
assert.deepEqual(q.take('p','2',2),[{candidate:'new'}]);
assert.deepEqual(q.take('p','1',2),[c]);
q.add('p','1',c,0);assert.deepEqual(q.take('p','1',20000),[]);
for(let i=0;i<90;i++)q.add('p','3',{candidate:String(i)},2);
assert.equal(q.take('p','3',3).length,64);
q.add('p','4',c,0);q.add('x','4',c,0);q.retain(new Set(['x']));assert.deepEqual(q.take('p','4',1),[]);assert.deepEqual(q.take('x','4',1),[c]);
assert.equal(camConstraints.width.max,640);assert.equal(camConstraints.height.max,480);assert.equal(camConstraints.frameRate.max,15);
let applied;await configureSender({getParameters:()=>({encodings:[{}]}),setParameters:async v=>{applied=v;}},{width:1920,height:1080});
assert.equal(applied.encodings[0].maxBitrate,500000);assert.equal(applied.encodings[0].maxFramerate,15);assert.ok(applied.encodings[0].scaleResolutionDownBy>=3);
await configureSender({getParameters:()=>({encodings:[{}]}),setParameters:async()=>{throw Error('unsupported')}},{});
console.log('camera transport regression passed');
const {mintTurn,TURN_TTL_SECONDS}=await load('worker/cameraTurn.ts');
const baseServer={urls:['stun:stun.cloudflare.com:3478','turn:turn.cloudflare.com:3478?transport=udp','turns:turn.cloudflare.com:443?transport=tcp','turn:turn.cloudflare.com:53?transport=udp','turn:untrusted.example:443'],username:'temp-user',credential:'temp-secret'};
let calls=0;
const fakeFetch=async(url,init)=>{calls++;assert.equal(url,'https://rtc.live.cloudflare.com/v1/turn/keys/key/credentials/generate-ice-servers');assert.equal(init.headers.Authorization,'Bearer api-secret');assert.equal(init.redirect,'error');assert.equal(JSON.parse(init.body).ttl,TURN_TTL_SECONDS);return new Response(JSON.stringify({iceServers:[baseServer]}));};
const servers=await mintTurn('key','api-secret',fakeFetch);
assert.equal(calls,1);assert.equal(servers[0].urls.length,3);assert.equal(servers[0].credential,'temp-secret');assert.ok(!JSON.stringify(servers).includes('api-secret'));
assert.deepEqual(await mintTurn('bad/path','api-secret',fakeFetch),[]);assert.equal(calls,1);
for(const payload of [{iceServers:{}},{iceServers:[{urls:'turn:evil.test',username:'user',credential:'secret'}]},{iceServers:[{urls:'turn:turn.cloudflare.com:3478'}]}])assert.deepEqual(await mintTurn('key','api-secret',async()=>new Response(JSON.stringify(payload))),[]);
assert.deepEqual(await mintTurn('key','api-secret',async()=>new Response('{}',{status:503})),[]);
const {ICE_CONFIG,createTurnResolver}=await load('src/turnConfig.ts');
const defaultFetch=globalThis.fetch;
try{
 let requests=0;globalThis.fetch=async(url,init)=>{requests++;assert.equal(init.cache,'no-store');return new Response(JSON.stringify({iceServers:servers,ttl:14400}));};
 const resolver=createTurnResolver();const result=await Promise.all([resolver.get('123456','a'),resolver.get('123456','a')]);
 assert.equal(requests,1);assert.equal(result[0].iceTransportPolicy,'all');assert.equal(result[0].iceServers.length,2);assert.equal(result[0],result[1]);
 await resolver.get('234567','b');assert.equal(requests,2);
 resolver.clear();globalThis.fetch=async()=>{throw Error('unavailable')};assert.equal(await resolver.get('123456','a'),ICE_CONFIG);
}finally{globalThis.fetch=defaultFetch;}
console.log('TURN provider validation, client caching and STUN fallback passed');

const {cameraForEntry}=await load('src/cameraEntry.ts');
for(const unsupported of [false,true]){
 let limits;
 const track={enabled:true,readyState:'live',getSettings:()=>({}),getCapabilities:()=>({}),getConstraints:()=>({facingMode:{ideal:'user'}}),applyConstraints:async v=>{limits=v;if(unsupported)throw Error('limit unavailable');},stop(){}};
 const stream={getVideoTracks:()=>[track],getTracks:()=>[track]};
 assert.equal(await cameraForEntry({getUserMedia:async()=>stream}),stream);
 assert.equal(limits.width.max,640);assert.equal(limits.height.max,480);assert.equal(limits.frameRate.max,15);assert.equal(track.enabled,false);
}
console.log('Production camera strict limit and compatible disabled-track fallback passed.');
