import assert from 'node:assert/strict';
import * as show from '../src/showRounds.ts';
import {scoreDelta,canSetRound,rankTeams,FINAL_DRUM_MS,scoreHidden} from '../src/showRounds.ts';
import {RESULT_DRUM_MS,RESULT_DRUM_END_MS} from '../src/resultTimeline.ts';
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
 assert.equal(scoreHidden(false,2,undefined),false);assert.equal(FINAL_DRUM_MS,2460);assert.equal(FINAL_DRUM_MS,RESULT_DRUM_MS);
 assert.equal(typeof show.finalMedal,'function','Podium rank must map to a medal');
 assert.deepEqual([1,2,3,4,0,-1,1.5].map(r=>show.finalMedal(r)?.kind),['gold','silver','bronze',undefined,undefined,undefined,undefined]);
 assert.deepEqual(rankTeams(a).map(t=>show.finalMedal(t.rank)?.kind),['gold','gold','bronze']);
 const rate=[8000,11025,16000,22050,24000,32000,44100,48000,88200,96000][pass];
 // At each supported rate, ranking aligns to the original cymbal, not a repeated prefix.
 const attack=Math.round(rate*2.46),length=Math.round(rate*7.65);
 assert.equal(Math.round(rate*FINAL_DRUM_MS/1000),attack);
 assert.ok(attack>0&&attack<length);
 assert.ok(length/rate*1000<=RESULT_DRUM_END_MS&&RESULT_DRUM_END_MS-length/rate*1000<300);
 console.log('PASS show rounds review scenario '+(pass+1));
}

 // The board holds the previous total until the very same mark boundary as the cameras.
 for(const [round,correct,wrong] of [[0,30,-20],[1,50,-30],[2,100,-100]]){
  for(const base of [-120,0,150]){
   for(const [answer,delta] of [[{eligible:true,choice:0,correct:true},correct],[{eligible:true,choice:null,correct:false},wrong],[{eligible:false,choice:null,correct:false},0]]){
    assert.equal(show.announcementScore(base+delta,true,round,answer,true),base);
    assert.equal(show.announcementScore(base+delta,true,round,answer,false),base+delta);
   }
  }
 }
 assert.equal(show.announcementScore(100,false,0,{choice:1,correct:true},true),0);
 assert.equal(show.announcementScore(100,false,0,{choice:1,correct:true},false),100);
 assert.equal(show.announcementScore(100,false,0,{choice:null,correct:false},true),100);
 assert.equal(show.announcementScore(100,true,0,undefined,true),100);
 console.log('PASS announcement score: prior totals, missed answers, late join, legacy, release');
