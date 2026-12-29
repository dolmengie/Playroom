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

// New rooms have a versioned 18-game plan; legacy rooms keep existing rules.
const {AVAILABLE_GAMES}=await import('../src/brainGames.ts');
assert.equal(show.SIX_GAME_PLAN,'six-v1');
const plan=show.SIX_ROUNDS;
assert.equal(plan.length,3);
assert.ok(plan.every(r=>r.length===6));
assert.deepEqual([...plan.flat()].sort(),AVAILABLE_GAMES.map(g=>g.id).sort());
for(const [round,ids] of plan.entries()){
 assert.ok(ids.some(id=>AVAILABLE_GAMES.find(g=>g.id===id).category==='청각'));
 assert.ok(new Set(ids.map(id=>AVAILABLE_GAMES.find(g=>g.id===id).category)).size>=4);
 for(const id of AVAILABLE_GAMES.map(g=>g.id))assert.equal(show.planAllowsGame(round,id),ids.includes(id));
 const keys=ids.map(id=>id+':'+round);
 assert.equal(show.planRoundCounts(keys)[round],6);
 for(let n=0;n<6;n++)assert.equal(show.planCanAdvance(round,round+1,keys.slice(0,n)),false);
 assert.equal(show.planCanAdvance(round,round+1,keys),round<2);
 assert.equal(show.planCanAdvance(round,round+2,keys),false);
}
const allKeys=plan.flatMap((ids,r)=>ids.map(id=>id+':'+r));
assert.equal(show.planCanFinish(2,allKeys),true);
assert.equal(show.planCanFinish(2,allKeys.slice(0,-1)),false);
assert.equal(show.planCanFinish(1,allKeys),false);
assert.deepEqual(show.planRoundCounts([...allKeys,...allKeys,'can-can:0','clock:0']),[6,6,6]);
const {briefingSeconds,BRIEFING_SECONDS}=await import('../src/briefingTimeline.ts');
for(const round of [0,1,2])assert.equal(briefingSeconds(round,true),BRIEFING_SECONDS);
console.log('PASS new 18-game plan: complete catalog, uniqueness, category balance, gates, progress and full briefing');

// Random plans retain all titles and spread each category as evenly as possible.
const plans=new Set();
const positions=new Map(AVAILABLE_GAMES.map(g=>[g.id,new Set()]));
for(let seed=1;seed<=200;seed++){
 let x=Math.imul(seed,2654435761)>>>0;
 const random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const rounds=show.createRandomRoundGames(AVAILABLE_GAMES,random);
 assert.equal(rounds.length,3);
 assert.ok(rounds.every(r=>r.length===6));
 assert.deepEqual(rounds.flat().sort(),AVAILABLE_GAMES.map(g=>g.id).sort());
 plans.add(JSON.stringify(rounds));
 for(const [i,ids] of rounds.entries()){
  for(const id of ids)positions.get(id).add(i);
  const cats=ids.map(id=>AVAILABLE_GAMES.find(g=>g.id===id).category);
  assert.equal(cats.filter(c=>c==='청각').length,1);
  assert.ok(new Set(cats).size>=4);
  for(const g of AVAILABLE_GAMES)assert.equal(show.planAllowsGame(i,g.id,rounds),ids.includes(g.id));
 }
 for(const cat of new Set(AVAILABLE_GAMES.map(g=>g.category))){
  const counts=rounds.map(r=>r.filter(id=>AVAILABLE_GAMES.find(g=>g.id===id).category===cat).length);
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
 }
 const keys=rounds.flatMap((ids,r)=>ids.map(id=>id+':'+r));
 assert.deepEqual(show.planRoundCounts(keys,rounds),[6,6,6]);
 assert.ok(show.planCanFinish(2,keys,rounds));
 assert.ok(!show.planCanFinish(2,keys.slice(0,-1),rounds));
 assert.ok(!show.planCanAdvance(0,1,keys.slice(0,5),rounds));
 assert.ok(show.planCanAdvance(0,1,keys.slice(0,6),rounds));
}
assert.ok(plans.size>190);
assert.ok([...positions.values()].every(v=>v.size===3),'Every title can appear in every round');
assert.equal(show.planCanFinish(2,[],[]),false);
console.log('PASS 200 seeded random room plans: all titles, all rounds, category balance, score gates');

// Solo show contracts. No user records or production endpoints.
const {getDesignedRound,roundRandom}=await import('../src/roundDesign.ts');
const exercises=await import('../src/tutorialExamples.ts');
for(let seed=0;seed<500;seed++){
 const plan=show.createRandomRoundGames(AVAILABLE_GAMES,roundRandom(seed,0));
 for(const r of [0,1,2]){
  const clock=getDesignedRound('clock',r,seed,2);
  const pairs=clock.options.map(v=>v.match(/\d+/g).map(Number));
  for(const k of [0,1])for(const p of pairs)assert.equal(pairs.filter(q=>q[k]===p[k]).length,2,'Clock candidates must form a rectangle');
  assert.equal(clock.options[clock.answer],clock.solution);
  if(r===0&&clock.numbers[1]%15===0)assert.ok(pairs.every(p=>p[1]%15===0));
  const count=plan[r].filter(id=>['number-combo','balloon-pop','picture-puzzle','stepping-stones'].includes(id)).length;
  assert.ok(count===1||count===2);
  if(!r)continue;
  const d=getDesignedRound('dance-dance',r,seed,2),rows=d.options.map(s=>s.split('-'));
  assert.equal(d.options[d.answer],d.solution);
  assert.equal(rows[0].length,r===1?5:7);
  assert.equal(rows[0].filter((_,i)=>new Set(rows.map(x=>x[i])).size===2).length,rows[0].length-1);
  for(const row of rows)for(const [i,x] of row.entries())assert.ok([2,4].includes(rows.filter(y=>y[i]===x).length));
 }
}
for(const r of [0,1,2]){
 const f=exercises.tutorialFor('count-fish',r),s=exercises.tutorialFor('sprint',r);
 assert.equal(parseInt(f.answer),f.scene.tokens.filter(x=>!r||x===['','blue','puffer'][r]).length);
 const [a,b,c]=s.scene.numbers;
 assert.equal(parseInt(s.answer),[100-a,200-a-b,c-a][r]);
}
assert.equal(show.validSoloSeat(['가','나'],['1번','2번'],'1번',['나']),false);
assert.equal(show.validSoloSeat(['가','나'],['1번','2번'],'1번',['가','나']),false);
assert.equal(show.validSoloSeat(['가','나'],['1번','2번'],'1번',['가']),true);
assert.equal(show.validSoloSeat(['가','나'],['1번','2번'],'3번',['가']),false);
console.log('PASS paired choices, distributed sequence load, round examples and single-player seats');
