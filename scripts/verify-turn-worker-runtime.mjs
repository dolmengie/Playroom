// Exercise the real Workers HTTP implementation, not Node's fetch substitute.
// All outbound requests are intercepted by a synthetic provider; no secrets or
// production traffic are used.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import * as mfPackage from 'miniflare';
const text=stripTypeScriptTypes(readFileSync(process.argv[2]||'worker/cameraTurn.ts','utf8'));
const scripts=[
 {type:'ESModule',path:'index.mjs',contents:`import {mintTurnDetailed} from './cameraTurn.mjs'; export default {async fetch(request){const path=new URL(request.url).pathname;return Response.json(await mintTurnDetailed(path.slice(1),'fixture-secret'));}};`},
 {type:'ESModule',path:'cameraTurn.mjs',contents:text}
];
let calls=[];
const options={workers:[{name:'turn-fixture',modules:scripts,compatibilityDate:'2026-12-07',compatibilityFlags:['nodejs_compat'],outboundService:async request=>{
 calls.push({url:request.url,authorization:request.headers.get('authorization')});
 const key=new URL(request.url).pathname.split('/')[4];
 assert.ok(request.url.startsWith('https://rtc.live.cloudflare.com/v1/turn/keys/'));
 assert.equal(request.method,'POST');
 assert.equal(request.headers.get('authorization'),'Bearer fixture-secret');
 assert.equal((await request.json()).ttl,14400);
 if(key==='redirect')return new Response(null,{status:302,headers:{Location:'https://untrusted.invalid/'}});
 if(key==='retry'&&calls.filter(c=>c.url.includes('/keys/retry/')).length===1)return new Response(null,{status:503});
 return Response.json({iceServers:[{urls:['turn:turn.cloudflare.com:3478'],username:'fixture-user',credential:'fixture-password'}]});
}}]};
const mf=new mfPackage.Miniflare(mfPackage.convertV4MiniflareOptions?mfPackage.convertV4MiniflareOptions(options):options);
try{
 const call=async key=>(await mf.dispatchFetch('http://fixture/'+key)).json();
 const success=await call('key');assert.equal(success.diagnostic.code,'issued');assert.equal(calls.length,1);
 const redirect=await call('redirect');assert.deepEqual(redirect,{iceServers:[],diagnostic:{code:'provider_http',httpStatus:302}});assert.equal(calls.length,2);
 const retry=await call('retry');assert.equal(retry.diagnostic.code,'issued');assert.equal(calls.length,4);
 assert.ok(calls.every(c=>c.url.startsWith('https://rtc.live.cloudflare.com/')));
 console.log('Actual workerd TURN fetch, blocked redirects and bounded retry passed');
}finally{await mf.dispose();}
