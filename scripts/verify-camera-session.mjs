import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync(p,'utf8'))).toString('base64'));
const {createSenderQualityController,relayProfile,createStallMonitor}=await load('src/cameraTransport.ts');

let count=5,route='direct',params={encodings:[{}]},calls=0;
const sender={track:{kind:'video',getSettings:()=>({width:640,height:480})},getParameters:()=>structuredClone(params),setParameters:async v=>{calls++;params=v;}};
const pc={connectionState:'connected',getStats:async()=>route,getSenders:()=>[sender]};
const quality=createSenderQualityController(pc,()=>true,s=>s,()=>count);
for(const [n,path,rate,fps,width] of [
 [5,'direct',500000,15,640],[8,'direct',240000,10,384],[8,'turn',180000,10,320],
 [7,'unknown',180000,10,320],[5,'turn',300000,12,480],[6,'turn',180000,10,320],[5,'direct',500000,15,640]
]){
 count=n;route=path;await quality.refresh();
 const e=params.encodings[0];assert.equal(e.maxBitrate,rate,'sender budget at '+n+' cameras '+path);
 assert.equal(e.maxFramerate,fps);assert.equal(e.scaleResolutionDownBy??1,640/width);
 const before=calls;await quality.refresh();assert.equal(calls,before);
}
for(const shared of [true,false]){
 const small=relayProfile(shared,5),large=relayProfile(shared,8);
 assert.ok(small.interval>=(shared?500:300));assert.ok(large.interval>=small.interval);
 assert.ok(large.interval<1500);assert.ok(large.width<=240&&large.height<=180);
}
console.log('Live count changes, TURN, route uncertainty and JPEG budgets passed');

const counter=(timestamp,frames,id='video')=>({timestamp,frames,id});
for(let target=0;target<8;target++){
 const watch=createStallMonitor(),requests=[];
 for(let round=1;round<=3;round++){
  for(let show=0;show<6;show++){
   watch.resetSamples();
   for(let step=0;step<6;step++)for(let i=0;i<8;i++){
    const now=((round*6+show)*20+step)*2000;
    const stalled=i===target&&round===3&&show===3;
    if(watch.sample(String(i),'gen',counter(now,stalled?100:100+step),now,true,true))requests.push([i,round,show]);
   }
  }
 }
 assert.deepEqual(requests,[[target,3,3]]);
}
console.log('8 senders × 18 reveals, one frozen stream in round 3 at each seat passed');

// A transport restart, expired sample or inactive reveal cannot contribute
// time towards a new freeze. Rate limit even across replacement generations.
{
 const watch=createStallMonitor();
 const sample=(t,gen='a',frames=10,eligible=true)=>watch.sample('p',gen,counter(t,frames),t,eligible,true);
 assert.equal(sample(0),false);
 assert.equal(sample(2000),false);
 assert.equal(sample(4000,'a',10,false),false);
 assert.equal(sample(6000),false);
 assert.equal(sample(8000),false);
 assert.equal(sample(10000,'b'),false);
 assert.equal(sample(12000,'b'),false);
 assert.equal(sample(14000,'b',11),false);
 assert.equal(sample(16000,'b',11),false);
 assert.equal(sample(20000,'b',11),false);
 assert.equal(sample(22000,'b',11),false);
 assert.equal(sample(24000,'b',11),true);
 watch.resetSamples();
 for(let t=26000;t<54000;t+=2000)assert.equal(sample(t,'c'),false);
 assert.equal(sample(54000,'c'),true);
 watch.retain(new Set());
 assert.equal(sample(56000),false);
 assert.equal(sample(58000),false);
 assert.equal(sample(60000),true);
}
console.log('Foreground/reveal gates, generation changes, stale samples and cooldown passed');

{
 const watch=createStallMonitor();
 for(let t=0;t<=12000;t+=2000)assert.equal(watch.sample('cam','a',counter(t,0),t,true,false),false);
 assert.equal(watch.sample('cam','a',counter(14000,0),14000,true,true),true);
 assert.equal(watch.sample('other','b',null,14000,true,true),false);
}
console.log('No recovery without an active fallback and decoded frame evidence');
