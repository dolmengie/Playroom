import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=(path,replacements={})=>{let code=stripTypeScriptTypes(readFileSync(path,'utf8'));for(const [k,v] of Object.entries(replacements))code=code.replaceAll("'"+k+"'",JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')};
const geometry=load('src/sceneGeometry.ts'),audio=load('src/quizAudio.ts');
const {melonSeeds}=await import(geometry),{audioPlan,QUIZ_AUDIO_START_DELAY,FART_TONE_DURATION}=await import(audio);
const {countProofPlan,countProofFrame,advanceCountCue}=await import(load('src/countProof.ts',{'./sceneGeometry':geometry,'./quizAudio':audio}));
const {getDesignedRound}=await import(load('src/roundDesign.ts'));
const {BRAIN_GAMES}=await import(load('src/brainGames.ts'));
const {revealPlayback}=await import(load('src/gameMotion.ts'));
const {drumBoostSample,drumBoostCurve}=await import(load('src/drumDynamics.ts'));
const supported=['spot-difference','count-fish','watermelon-seeds','target','fart-count'];
let rounds=0,events=0;
for(let pass=0;pass<10;pass++){
 for(let k=0;k<50;k++)for(const {id} of BRAIN_GAMES)for(let r=0;r<3;r++){
  const seed=(Math.imul(pass+1,2654435761)+k*7919)>>>0,d=getDesignedRound(id,r,seed),plan=countProofPlan(id,r,d);
  // 1. Scope: never change non-counting games.
  if(!supported.includes(id)){assert.equal(plan,null);continue}
  assert.ok(plan&&plan.steps.length,id);
  const steps=plan.steps;
  // 2. Match the original independently scored answer.
  assert.equal(countProofFrame(plan,Infinity).total+plan.unit,d.solution,id);
  // 3. Unique identities, eligibility and exclusion.
  assert.equal(new Set(steps.map(s=>s.index)).size,steps.length);
  const expected=id==='count-fish'?d.tokens.flatMap((v,i)=>r===0||v===(r===1?'blue':'puffer')?[i]:[]):id==='spot-difference'?d.tokens.flatMap((v,i)=>v!==d.other[i]?[i]:[]):id==='watermelon-seeds'?melonSeeds(...d.numbers).flatMap((s,i)=>s.black?[i]:[]):id==='target'?d.numbers.map((_,i)=>i):d.audio.map((_,i)=>i);
  assert.deepEqual(steps.map(s=>s.index).sort((a,b)=>a-b),expected,id);
  // 4. Order, positive time and every step before final answer.
  assert.ok(steps.every((s,i)=>s.at>=0&&s.at<plan.duration&&(!i||s.at-steps[i-1].at>.25)));
  // 5. Exactly zero before the first check; every frame retains prior checks.
  const zero=countProofFrame(plan,0);assert.equal(zero.total,0);assert.equal(zero.marks.size,0);assert.equal(zero.current,-1);
  let total=0,checked=0,cursor={scope:"",seen:0};for(const [i,s] of steps.entries()){
   const before=countProofFrame(plan,s.at-1e-7),at=countProofFrame(plan,s.at);
   // 6. Every step increments once, silent events do not increment.
   assert.equal(before.total,total);total+=s.value;assert.equal(at.total,total);assert.equal(at.marks.size,i+1);
   assert.equal(at.marks.get(s.index),s.value?total:0);assert.equal(at.current,s.index);
   checked+=Number(s.value>0);assert.equal(at.checked,checked);
   const cue=advanceCountCue(cursor,'round-1',plan,i+1,true);assert.equal(cue.play,s.value>0);cursor=cue.cursor;
   assert.equal(advanceCountCue(cursor,'round-1',plan,i+1,true).play,false,'No duplicate cue on rerender');
   const muted=advanceCountCue({scope:'round-1',seen:i},'round-1',plan,i+1,false);
   assert.equal(muted.play,false);assert.equal(advanceCountCue(muted.cursor,'round-1',plan,i+1,true).play,false,'No stale cue on unmute');
   assert.equal(advanceCountCue(cursor,'round-2',plan,1,true).play,steps[0].value>0,'Fresh round resets cursor');
   assert.equal(advanceCountCue(cursor,'',null,0,true).play,false);
   for(const [index,value] of before.marks)assert.equal(at.marks.get(index),value);
   // 7. Actual sound time, integer score and no false check.
   if(id==='fart-count'){const p=audioPlan(id,d.audio).steps[0];assert.equal(s.at,QUIZ_AUDIO_START_DELAY+p.start+i*p.interval+FART_TONE_DURATION);assert.equal(s.value,+!!d.audio[i]);}
   else if(id==='target')assert.equal(s.value,d.numbers[s.index]);
   else assert.equal(s.value,1);
   events++;
  }
  // 8. Complete/hold/ready boundaries, including audio playback.
  const isAudio=id==='fart-count',len=plan.duration*(isAudio?1:2),review=revealPlayback(len,isAudio,0);
  assert.equal(review.stage,'slate');assert.equal(revealPlayback(len,isAudio,1.2).stage,'replay');
  assert.ok(!countProofFrame(plan,plan.duration-1e-7).complete);
  assert.ok(countProofFrame(plan,plan.duration).complete);
  assert.equal(revealPlayback(len,isAudio,review.total-1e-6).stage,'proof');
  assert.equal(revealPlayback(len,isAudio,review.total).stage,'ready');
  // 9. Frame skips, pause/rejoin and fresh round do not mutate earlier frames.
  assert.deepEqual(countProofFrame(plan,steps[0].at),countProofFrame(plan,steps[0].at));
  assert.equal(countProofFrame(plan,0).marks.size,0);assert.equal(countProofFrame(plan,NaN).marks.size,0);assert.equal(countProofFrame(plan,-10).marks.size,0);
  // 10. Geometry: all visible seed labels can coexist; no hidden objects.
  if(id==='watermelon-seeds'){const a=melonSeeds(...d.numbers);for(let i=0;i<a.length;i++){const s=a[i];assert.ok(((s.x-200)/150)**2+((s.y-25)/133)**2<1);for(let j=0;j<i;j++)assert.ok(Math.hypot(a[j].x-s.x,a[j].y-s.y)>=25);}}
  rounds++;
 }
 // Drum only, exact 1.8× below knee, monotonic, bounded, odd-symmetric, no DC.
 const curve=drumBoostCurve();assert.equal(curve.length,8193);assert.equal(curve[4096],0);
 for(let j=0;j<curve.length;j++){const x=j/4096-1;assert.ok(Math.abs(curve[j])<=.981);assert.ok(j===0||curve[j]>=curve[j-1]);assert.ok(Math.abs(curve[j]+curve[curve.length-1-j])<1e-6);if(Math.abs(x)<=.82/1.8)assert.ok(Math.abs(curve[j]-x*1.8)<1e-6)}
 assert.equal(drumBoostSample(.4),.4*1.8);
 console.log('Count proof audit '+(pass+1)+'/10: 750 count rounds, 10 perspectives, drum gain and limiter');
}
const show=readFileSync('src/ShowSound.ts','utf8'),app=readFileSync('src/App.tsx','utf8'),scene=readFileSync('src/GameScenes.tsx','utf8');
assert.equal((show.match(/createWaveShaper\(/g)||[]).length,1);assert.ok(show.includes('g.connect(boost);boost.connect(c.destination)')&&show.includes('boost.disconnect()')&&show.includes("source.start(0,offset)"));
assert.ok(show.includes('countCheck:[[1320,0,.12]]')&&app.includes("sound.cue('countCheck')")&&app.includes('data-count-checked'));
assert.ok(app.includes('proof={countFrame}')&&app.includes('countFrame.total')&&app.includes("review.stage==='replay'&&!countingReview"));
assert.ok(scene.includes('QUIZ_AUDIO_START_DELAY')&&scene.includes('data-count-current')&&scene.includes('data-audio-count-slot'));
console.log('Total count rounds '+rounds+'; '+events+' discrete marker boundaries; non-count game scope, drum curve and render integration verified.');
// Measure the real selected PCM (not an artificial tone) at several slider levels.
// At default volume the few peak-limited samples must not erase the audible boost.
const drum=readFileSync('assets/audio/result/result-drum.wav');
for(const level of [.1,.35,.65,1]){
 let before=0,after=0,peak=0;
 for(let i=44;i<drum.length;i+=2){
  const original=drum.readInt16LE(i)/32768*Math.min(1,level*1.35),boosted=drumBoostSample(original);
  const x=original*1.5,a=Math.abs(x),prior=Math.sign(x)*(a<=.82?a:.82+.16*Math.tanh((a-.82)/.16));
  before+=prior*prior;after+=boosted*boosted;peak=Math.max(peak,Math.abs(boosted));
 }
 const ratio=Math.sqrt(after/before);assert.ok(ratio>=1.18&&ratio<=1.200001&&peak<=.981);
 console.log('Recorded drum @ '+level+': RMS ×'+ratio.toFixed(4)+', peak '+peak.toFixed(4));
}
