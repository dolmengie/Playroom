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
const fakeFetch=async(url,init)=>{calls++;assert.equal(url,'https://rtc.live.cloudflare.com/v1/turn/keys/key/credentials/generate-ice-servers');assert.equal(init.headers.Authorization,'Bearer api-secret');assert.equal(init.redirect,'manual');assert.equal(JSON.parse(init.body).ttl,TURN_TTL_SECONDS);return new Response(JSON.stringify({iceServers:[baseServer]}));};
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

// TURN issuance diagnostics: provider response text/credentials must never be
// copied to diagnostic fields, only stable codes and bounded HTTP status.
const {mintTurnDetailed,TURN_PROVIDER_TIMEOUT_MS}=await load('worker/cameraTurn.ts');
const {normalizeTurnDiagnostic,TURN_CLIENT_TIMEOUT_MS}=await load('src/turnConfig.ts');
const sensitive='never-display-this-token';
const cases=[
 ['missing_both',undefined,undefined,()=>{throw Error('must not fetch')}],
 ['missing_key_id','',sensitive,()=>{throw Error('must not fetch')}],
 ['missing_key_secret','key',' ',()=>{throw Error('must not fetch')}],
 ['invalid_key_id','bad/path',sensitive,()=>{throw Error('must not fetch')}],
 ...[401,403,404,429,503].map(status=>['provider_http','key',sensitive,async()=>new Response(sensitive,{status}),status]),
 ['invalid_response','key',sensitive,async()=>new Response(JSON.stringify({iceServers:[{urls:'turn:evil.test',username:sensitive,credential:sensitive}]}))]
];
for(const [index,[code,key,secret,provider,status]] of cases.entries()){
 const out=await mintTurnDetailed(key,secret,provider);
 assert.deepEqual(out.iceServers,[]);assert.equal(out.diagnostic.code,code);assert.equal(out.diagnostic.httpStatus,status);
 assert.doesNotMatch(JSON.stringify(out),new RegExp(sensitive));
 assert.deepEqual(normalizeTurnDiagnostic({...out.diagnostic,secret:sensitive,url:'example'}),out.diagnostic);
 const oldFetch=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response(JSON.stringify({...out,ttl:0}));
  const resolver=createTurnResolver();
  const [a,b]=await Promise.all([resolver.getWithDiagnostic('123456','host'),resolver.getWithDiagnostic('123456','host')]);
  assert.equal(a,b);assert.equal(a.config,ICE_CONFIG);assert.deepEqual(a.diagnostic,out.diagnostic);resolver.clear();
 }finally{globalThis.fetch=oldFetch;}
 console.log('TURN issuance review case '+(index+1)+'/10 passed: '+code+(status?' '+status:''));
}
assert.ok(TURN_CLIENT_TIMEOUT_MS>TURN_PROVIDER_TIMEOUT_MS);
assert.deepEqual((await mintTurnDetailed('key',sensitive,async()=>{throw Error(sensitive)})).diagnostic,{code:'provider_network'});
assert.deepEqual((await mintTurnDetailed('key',sensitive,async()=>new Response('not json'))).diagnostic,{code:'invalid_response'});
const ok=await mintTurnDetailed(' key ',' '+sensitive+' ',async(url,init)=>{assert.match(url,/\/key\//);assert.equal(init.headers.Authorization,'Bearer '+sensitive);return new Response(JSON.stringify({iceServers:[baseServer]}));});
assert.equal(ok.diagnostic.code,'issued');assert.equal(ok.iceServers.length,1);
assert.deepEqual(normalizeTurnDiagnostic({code:'arbitrary '+sensitive,httpStatus:401}),{code:'unknown'});
assert.deepEqual(normalizeTurnDiagnostic({code:'provider_http',httpStatus:800,secret:sensitive}),{code:'provider_http'});
const savedTimeout=AbortSignal.timeout;
try{
 AbortSignal.timeout=()=>AbortSignal.abort(new DOMException('test timeout','TimeoutError'));
 assert.deepEqual((await mintTurnDetailed('key',sensitive,async(_url,init)=>{init.signal.throwIfAborted();})).diagnostic,{code:'provider_timeout'});
}finally{AbortSignal.timeout=savedTimeout;}
const savedFetch=globalThis.fetch,savedSetTimeout=globalThis.setTimeout;
try{
 for(const [response,expected] of [
  [new Response('{}',{status:401}),{code:'room_http',httpStatus:401}],
  [new Response('{}',{status:410}),{code:'room_http',httpStatus:410}],
  [new Response('not JSON'),{code:'client_response'}],
  [new Response(JSON.stringify({iceServers:[],diagnostic:{code:'issued'}})),{code:'client_response'}],
  [new Response(JSON.stringify({iceServers:ok.iceServers,ttl:14400,diagnostic:{code:'issued'}})),{code:'issued'}],
 ]){
  globalThis.fetch=async()=>response;const resolver=createTurnResolver();
  const result=await resolver.getWithDiagnostic('123456','host');assert.deepEqual(result.diagnostic,expected);resolver.clear();
 }
 globalThis.fetch=async()=>{throw Error(sensitive)};assert.deepEqual((await createTurnResolver().getWithDiagnostic('123456','host')).diagnostic,{code:'client_network'});
 globalThis.setTimeout=(fn,n,...args)=>savedSetTimeout(fn,n===TURN_CLIENT_TIMEOUT_MS?1:n,...args);
 globalThis.fetch=async(_url,init)=>new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(Error(sensitive)),{once:true}));
 assert.deepEqual((await createTurnResolver().getWithDiagnostic('123456','host')).diagnostic,{code:'client_timeout'});
}finally{globalThis.fetch=savedFetch;globalThis.setTimeout=savedSetTimeout;}
console.log('TURN diagnostic timeout, success, scope, response and secret redaction contracts passed');

let retryCalls=0;
const retried=await mintTurnDetailed('key',sensitive,async()=>{if(++retryCalls===1)throw Error('transient '+sensitive);return new Response(JSON.stringify({iceServers:[baseServer]}));});
assert.equal(retryCalls,2);assert.equal(retried.diagnostic.code,'issued');
for(const status of [301,302,307,308,401,403,404,429,500,502,503,504]){
 let n=0;const out=await mintTurnDetailed('key',sensitive,async(_url,init)=>{n++;assert.equal(init.redirect,'manual');return new Response(null,{status,headers:{Location:'https://untrusted.example/'}});});
 assert.equal(n,[502,503,504].includes(status)?2:1);assert.deepEqual(out.diagnostic,{code:'provider_http',httpStatus:status});assert.deepEqual(out.iceServers,[]);
}
for(const secret of ['Bearer '+sensitive,'abc\ndef','한글','abc:def','x'.repeat(513)]){
 let n=0;const out=await mintTurnDetailed('key',secret,async()=>{n++;throw Error('invalid secret should not reach fetch');});
 assert.equal(n,0);assert.deepEqual(out.diagnostic,{code:'invalid_key_secret'});assert.deepEqual(normalizeTurnDiagnostic(out.diagnostic),out.diagnostic);
}
console.log('TURN bounded retry, redirect refusal and secret validation passed');

// Actual selected ICE route controls only sender encoding; capture and
// authorization are unaffected. Synthetic stats ensure both sides of TURN work.
const {cameraSendProfiles,createSenderQualityController}=await load('src/cameraTransport.ts');
const {summarizeCameraStats}=await load('src/cameraDiagnostics.ts');
assert.deepEqual(cameraSendProfiles,{direct:{width:640,height:480,fps:15,bitrate:500000},turn:{width:480,height:360,fps:12,bitrate:300000}});
const pair={id:'pair',type:'candidate-pair',localCandidateId:'l',remoteCandidateId:'r',state:'succeeded',nominated:true};
const stats=(l='host',r='srflx')=>[
 {id:'t',type:'transport',selectedCandidatePairId:'pair'},pair,
 {id:'l',type:'local-candidate',candidateType:l},
 {id:'r',type:'remote-candidate',candidateType:r},
 // A gathered but unused relay candidate must not reduce direct quality.
 {id:'unused',type:'local-candidate',candidateType:'relay'}
];
for(let cycle=1;cycle<=10;cycle++){
 let route=stats(),active=true,attempts=0,reads=0,fail=false,params={encodings:[{}]},inflight=0,maxInflight=0;
 const video={track:{kind:'video',getSettings:()=>({width:640,height:480})},getParameters:()=>structuredClone(params),setParameters:async v=>{attempts++;inflight++;maxInflight=Math.max(maxInflight,inflight);await Promise.resolve();inflight--;if(fail)throw Error('unsupported');params=v;}};
 const audio={track:{kind:'audio'},getParameters:()=>{throw Error('audio must not be modified');}};
 const pc={connectionState:'connected',getStats:async()=>{reads++;return route;},getSenders:()=>[video,audio]};
 const c=createSenderQualityController(pc,()=>active,report=>summarizeCameraStats(report).path);
 const quality=()=>params.encodings[0];
 await c.refresh();assert.equal(quality().maxBitrate,500000);assert.equal(quality().maxFramerate,15);assert.equal(quality().scaleResolutionDownBy??1,1);
 await c.refresh();assert.equal(attempts,1,'No per-poll setParameters for unchanged route');
 // Both local and remote relay selection, then a missing sample.
 route=stats('relay','srflx');await c.refresh();assert.equal(quality().maxBitrate,300000);assert.equal(quality().maxFramerate,12);assert.equal(quality().scaleResolutionDownBy,640/480);
 route=stats('host','relay');await c.refresh();assert.equal(attempts,2);
 route=[];await c.refresh();assert.equal(quality().maxBitrate,300000);assert.equal(attempts,2);
 route=stats();await c.refresh();assert.equal(quality().maxBitrate,500000);assert.equal(quality().maxFramerate,15);assert.equal(quality().scaleResolutionDownBy,1);
 // A failed application is retried; a force refresh after SDP is serialized.
 route=stats('relay','srflx');fail=true;await c.refresh();assert.equal(quality().maxBitrate,500000);
 fail=false;await c.refresh();assert.equal(quality().maxBitrate,300000);
 await Promise.all([c.refresh(true),c.refresh(true),c.refresh(true)]);await new Promise(r=>setTimeout(r,0));assert.equal(maxInflight,1);
 const before=attempts,observations=reads;active=false;await c.refresh(true);assert.equal(attempts,before);assert.equal(reads,observations);
 console.log('Adaptive camera quality contract '+cycle+'/10 passed');
}
// A stale asynchronous report must not modify a replacement peer.
{
 let active=true,resolveStats,sets=0;
 const pc={connectionState:'connected',getStats:()=>new Promise(r=>{resolveStats=r;}),getSenders:()=>[{track:{kind:'video',getSettings:()=>({width:640,height:480})},getParameters:()=>({encodings:[{}]}),setParameters:async()=>{sets++;}}]};
 const c=createSenderQualityController(pc,()=>active,r=>summarizeCameraStats(r).path);
 const pending=c.refresh();active=false;resolveStats(stats('relay','host'));await pending;assert.equal(sets,0);
}
assert.equal(await configureSender({getParameters:()=>({encodings:[]})},{},'turn'),false);
let small;await configureSender({getParameters:()=>({encodings:[{}]}),setParameters:async v=>{small=v;}},{width:320,height:240},'turn');assert.equal(small.encodings[0].scaleResolutionDownBy??1,1,'Never upscale a smaller video');

await import('./verify-camera-session.mjs');
