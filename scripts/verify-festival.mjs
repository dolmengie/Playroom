import assert from 'node:assert/strict';
import {getDesignedRound,directAnswer,MOTION_NAMES} from '../src/roundDesign.ts';
import {AVAILABLE_GAMES} from '../src/brainGames.ts';
import {scoreAt,targetPoints} from '../src/sceneGeometry.ts';
import {validAnswerInput} from '../src/gameUx.ts';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const code=stripTypeScriptTypes(readFileSync('src/gameEngine.ts','utf8')).replace("'./roundDesign'",JSON.stringify(new URL('../src/roundDesign.ts',import.meta.url).href));
const {getChallenge,answerEvidence}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
// Independent checks for replay, difficulty, choices, instructions, timing,
// input, displayed evidence, answer derivation, variety and screen geometry.
const offset=Number(process.env.FESTIVAL_OFFSET||0);
for(let r=0;r<3;r++){
 const answers=new Map(AVAILABLE_GAMES.map(g=>[g.id,new Set()]));
 const photos=new Set(),cluePairs=new Set(),suspects=new Set();
 for(let seed=offset;seed<offset+500;seed++)for(const {id} of AVAILABLE_GAMES){
  const d=getDesignedRound(id,r,seed,2),c=getChallenge(id,r,seed,2);
  assert.ok(c.instruction&&c.prompt);
  assert.equal(c.seconds,getChallenge(id,r,seed).seconds);
  assert.ok(answerEvidence(id,r,c,d).length>0);
  assert.ok(c.answer>=0&&c.answer<c.options.length);
  assert.deepEqual(c,getChallenge(id,r,seed,2));
  assert.equal(new Set(c.options).size,c.options.length);
  assert.ok(c.seconds>=5&&c.seconds<=32);
  if(id==='rice-thief'){
   assert.equal(c.actorCount,[6,8,10][r]);
   const ends=Array(c.actorCount).fill(0);
   c.swaps.forEach(([a,b],i)=>{
    const [start,end]=c.swapWindows[i];
    assert.ok(start>=ends[a]&&start>=ends[b]&&end>start&&end<c.seconds-1);
    ends[a]=ends[b]=end;
   });
   let slot=c.startSlot;
   for(const [a,b] of c.swaps)slot=slot===a?b:slot===b?a:slot;
   assert.equal(c.answer,slot); continue;
  }
  assert.equal(c.options[c.answer],d.solution);
  const spec=directAnswer(id,d);
  if(spec)assert.ok(validAnswerInput(spec.numeric?String(parseInt(d.solution)):d.solution.replaceAll('-',''),spec));
  answers.get(id).add(d.solution);
  if(id==='number-combo')assert.deepEqual([d.tokens.length,d.seconds,d.tokens.join('')],[[5,7,11][r],10,d.solution]);
  if(id==='stepping-stones')assert.deepEqual([d.numbers.length,d.marks[0],d.seconds,d.numbers.map(x=>x+1).join('-')],[[6,8,9][r],r+3,[9,8,7][r],d.solution]);
  if(id==='balloon-pop')assert.equal(d.solution,d.numbers.join(''));
  if(id==='clock'){
   if(!r)assert.equal(d.numbers[1]%5,0);
   assert.equal(d.solution,d.numbers[0]+'시 '+d.numbers[1]+'분');
  }
  if(id==='sprint'){
   const [a,b,c]=d.numbers;
   if(r===2)assert.ok(c-a>=10&&c%10<a%10);
   assert.equal(d.solution,[100-a,200-a-b,Math.abs(c-a)][r]+'m');
  }
  if(id==='missing-card')assert.equal(d.solution,d.tokens[d.marks[0]]);
  if(id==='watermelon-seeds')assert.equal(d.solution,d.numbers[0]+'개');
  if(id==='ringtone'||id==='xylophone')assert.deepEqual(d.references[d.answer],d.audio);
  if(id==='fart-count')assert.equal(d.audio.filter(Boolean).length+'번',d.solution);
  if(id==='dance-dance'){
   assert.equal(d.motions.length,[3,5,7][r]);
   assert.equal(d.motions.map(v=>MOTION_NAMES[v]).join('-'),d.solution);
  }
  if(id==='count-fish'&&r===2)assert.ok(d.tokens.length===30&&parseInt(d.solution)>=18);
  if(id==='count-fish')assert.equal(parseInt(d.solution),d.tokens.filter(x=>!r||x===(r===1?'blue':'puffer')).length);
  if(id==='target'){
   assert.equal(d.numbers.length,3+r);
   const points=targetPoints(d.numbers);
   for(let j=0;j<points.length;j++)for(let k=0;k<j;k++){
    assert.ok(Math.hypot(points[j].x-points[k].x,points[j].y-points[k].y)>10);
   }
   assert.ok(d.numbers.every(n=>d.numbers.filter(x=>x===n).length<=2));
   assert.equal(parseInt(d.solution),targetPoints(d.numbers).reduce((s,p)=>s+scoreAt(p.x,p.y),0));
  }
  if(id==='picture-puzzle'){
   photos.add(d.marks[0]);
   if(r===2)assert.ok(d.numbers.length===6&&d.numbers.every((x,i)=>x!==i));
   assert.ok(d.numbers.some((x,i)=>x!==i));
   assert.deepEqual(d.numbers.map((_,i)=>d.numbers.indexOf(i)+1),d.solution.split('-').map(Number));
  }
  if(id==='night-visitor'){
   cluePairs.add([...d.marks].sort().join());
   suspects.add(d.other.join('|'));
   assert.equal(d.clues.filter(x=>x.endsWith(' 아님')).length,r);
   const matches=d.tokens.filter(t=>d.clues.every(clue=>{
    const [key,v]=clue.split(': '),x=t.split('|')[['모자 색','배지','소품'].indexOf(key)];
    return v.endsWith(' 아님')?v.slice(0,-3)!==x:v===x;
   }));
   assert.equal(matches.length,1);assert.equal(d.labels[d.tokens.indexOf(matches[0])],d.solution);
  }
  if(id==='spot-difference')assert.equal(parseInt(d.solution),d.tokens.filter((x,i)=>x!==d.other[i]).length);
  if(id==='shapes')assert.equal(d.solution,d.other[(d.tokens.length-1)%d.other.length]);
 }
 for(const id of ['count-fish','target','spot-difference'])assert.ok(answers.get(id).size>=3,id+' needs varied answers R'+(r+1));
 assert.equal(photos.size,3);
 assert.equal(cluePairs.size,3);
 assert.equal(suspects.size,4);
 console.log('R'+(r+1),'fish / target / differences / photos',...['count-fish','target','spot-difference'].map(id=>answers.get(id).size),photos.size);
}

const {raceMotion,clockRotation,riceFrame}=await import('../src/gameMotion.ts');
for(let lane=0;lane<3;lane++){
 const end=[18,62,94][lane];
 let previous=0;
 for(let i=0;i<=100;i++){
  const {position}=raceMotion(i/20,5,end,lane);
  assert.ok(position>=previous&&position<=end);
  previous=position;
 }
 assert.equal(previous,end);
}
assert.notEqual(clockRotation(2,4.9,5),clockRotation(2,5,5));
for(let r=0;r<3;r++){
 const c=getChallenge('rice-thief',r,offset+42,2);
 const frame=riceFrame(c.actorCount,c.swaps,c.swapWindows,c.seconds);
 assert.deepEqual(frame.active,[]);
 assert.equal(frame.slots[c.answer],c.startSlot);
}
assert.equal(AVAILABLE_GAMES.length,18);
console.log('Festival: 27,000 seeded questions verified');

// A newly selected family opener should be tractable without changing
// reconstruction of earlier rounds or giving the finale extra help.
const {familyQuestionSeed}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.equal(typeof familyQuestionSeed,'function','Filter only the draw for new family questions');
for(const {id} of AVAILABLE_GAMES){
 const variants=new Set();
 for(let s=offset;s<offset+500;s++){
  const seed=familyQuestionSeed(id,0,s);
  assert.equal(familyQuestionSeed(id,1,s),s);
  assert.equal(familyQuestionSeed(id,2,s),s);
  assert.equal(seed,familyQuestionSeed(id,0,s));
  const c=getChallenge(id,0,seed,2),d=getDesignedRound(id,0,seed,2);
  if(id==='sprint')assert.equal(d.numbers[0]%10,0);
  if(id==='clock')assert.equal(d.numbers[1]%15,0);
  if(id==='count-fish')assert.ok(d.tokens.length<=11);
  if(id==='watermelon-seeds')assert.ok(d.numbers[1]<=5);
  if(id==='rice-thief'){
   let slot=c.startSlot,moves=0;
   for(const [a,b] of c.swaps){if(slot===a||slot===b){slot=slot===a?b:a;moves++;}}
   assert.ok(moves>=3&&moves<=5);assert.equal(c.answer,slot);
  }
  variants.add(c.options[c.answer]);
 }
 assert.ok(variants.size>=2,id+' needs answer variety');
}
console.log('Family opener draws and unchanged later seeds verified.');
