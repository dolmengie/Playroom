import assert from 'node:assert/strict';
import {scoreDelta,canSetRound,rankTeams,FINAL_DRUM_MS,scoreHidden,extendFinalDrumChannel} from '../src/showRounds.ts';
const tests=[0,1,2,3,4,5,6,7,8,9];
for(const pass of tests){
 for(const [r,yes,no] of [[0,30,-20],[1,50,-30],[2,100,-100]]){
  assert.equal(scoreDelta(r,true),yes); assert.equal(scoreDelta(r,false),no);
  assert.equal(scoreHidden(true,r,undefined),r===2);
  for(const next of [-1,0,1,2,3,1.5]) assert.equal(canSetRound(r,next),Number.isInteger(next)&&next>=r&&next<=2);
 }
 const a=[{teamId:'a',teamName:'A',score:pass-100},{teamId:'b',teamName:'B',score:pass+30},{teamId:'c',teamName:'C',score:pass+30}];
 assert.deepEqual(rankTeams(a).map(x=>[x.teamId,x.rank]),[['b',1],['c',1],['a',3]]);
 assert.equal(scoreHidden(true,2,'ranked'),false);
 for(const f of ['camera','drum'])assert.equal(scoreHidden(true,0,f),true);
 assert.equal(scoreHidden(false,2,undefined),false);assert.equal(FINAL_DRUM_MS,7380);
 const rate=[8000,11025,16000,22050,24000,32000,44100,48000,88200,96000][pass];
 const start=Math.round(rate*2.46),input=new Float32Array(Math.round(rate*7.65));input.fill(.12,0,start);input[start]=.9;
 const extended=extendFinalDrumChannel(input,rate);
 assert.equal(extended.length,input.length+2*start);assert.equal(extended.indexOf(input[start]),3*start);
 assert.equal(extended.filter(x=>x===input[start]).length,1);
 console.log('PASS show rounds review scenario '+(pass+1));
}
