import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=async(path,replacements={})=>{let code=stripTypeScriptTypes(readFileSync(path,'utf8'));for(const [k,v] of Object.entries(replacements))code=code.replaceAll("'"+k+"'",JSON.stringify(v)).replaceAll('"'+k+'"',JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');};
const designURL=await load('src/roundDesign.ts');const {getDesignedRound,DESIGNED_IDS,MOTION_NAMES,directAnswer,balloonEvents}=await import(designURL);const {getChallenge}=await import(await load('src/gameEngine.ts',{'./roundDesign':designURL}));const {BRAIN_GAMES}=await import(await load('src/brainGames.ts'));const {melonSeeds,targetPoints,scoreAt}=await import(await load('src/sceneGeometry.ts'));
assert.equal(BRAIN_GAMES.length,20);assert.equal(BRAIN_GAMES.filter(g=>g.available).length,18);assert.deepEqual(BRAIN_GAMES.filter(g=>!g.available).map(g=>g.id),['can-can','who-is-it']);assert.equal(DESIGNED_IDS.length,19);let count=0;
for(const seed of [undefined,1,2,3,17,99,1234,4294967295])for(const {id} of BRAIN_GAMES)for(let r=0;r<3;r++){const c=getChallenge(id,r,seed);assert.equal(c.options.length,id==='rice-thief'?[6,8,10][r]:4,id);assert.equal(new Set(c.options).size,c.options.length,id);assert.ok(Number.isInteger(c.answer)&&c.answer>=0&&c.answer<c.options.length,id);assert.ok(c.seconds>0&&c.prompt&&c.instruction,id);let expected;
 if(id==='rice-thief'){const a=Array.from({length:c.actorCount},(_,i)=>i);for(const [x,y] of c.swaps){assert.ok(x!==y&&x>=0&&x<c.actorCount&&y>=0&&y<c.actorCount);[a[x],a[y]]=[a[y],a[x]];}expected=(a.indexOf(c.startSlot)+1)+'번 종범이';}
 else{const d=getDesignedRound(id,r,seed);assert.deepEqual(d,getDesignedRound(id,r,seed),id+' repeatable seed');const spec=directAnswer(id,d);if(spec){const value=spec.numeric?String(parseInt(d.solution,10)):d.solution.replaceAll('-','');assert.ok(value.length<=spec.length&&[...value].every(n=>Number(n)>=spec.min&&Number(n)<=spec.max),id+' direct input valid');if(!spec.numeric)assert.equal(value.length,spec.length);if(spec.unique)assert.equal(new Set(value).size,value.length);}switch(id){
 case 'spot-difference':expected=d.tokens.filter((x,i)=>x!==d.other[i]).length+'개';break;
 case 'missing-card':if(r===0)assert.equal(d.tokens.length,6);expected=d.tokens[d.marks[0]];break;
 case 'night-visitor':case 'who-is-it':{const fields=['모자 색','배지','소품'];const matches=d.tokens.map((v,i)=>({row:v.split('|'),i})).filter(v=>d.clues.every(clue=>{const [field,val]=clue.split(': '),k=fields.indexOf(field);assert.ok(k>=0);return val.endsWith(' 아님')?v.row[k]!==val.slice(0,-3):v.row[k]===val;}));assert.equal(matches.length,1,id);expected=d.labels[matches[0].i];break;}
 case 'balloon-pop':assert.equal(d.numbers.length,[5,7,8][r]);assert.equal(new Set(d.numbers).size,d.numbers.length);assert.ok(d.numbers.every(n=>n>=1&&n<=d.marks[0]));expected=d.numbers.join('');break;
 case 'count-fish':assert.equal(Number.parseInt(d.solution),[11,14,18][r]);expected=d.tokens.filter(x=>r===0||x===(r===1?'blue':'puffer')).length+'마리';assert.ok((d.tokens.length-1)*Math.min(.76,(d.seconds-4.3)/Math.max(1,d.tokens.length-1))+4.2<d.seconds,id);break;
 case 'ringtone':case 'xylophone':{const matches=d.references.map((v,i)=>({v,i})).filter(x=>JSON.stringify(x.v)===JSON.stringify(d.audio));assert.equal(matches.length,1,id);expected=(matches[0].i+1)+'번';assert.ok(d.references.concat([d.audio]).reduce((a,v)=>a+v.length*(id==='ringtone'?.34:.45)+.9,0)<d.seconds,id);break;}
 case 'number-combo':expected=d.tokens.join('');assert.equal(d.tokens.length,[5,7,11][r]);assert.equal(spec.length,[5,7,11][r]);assert.equal(d.seconds,10);assert.ok(d.tokens.length*Math.min(1.5,(d.seconds-.4)/d.tokens.length)<d.seconds);break;
 case 'clock':expected=d.numbers[0]+'시 '+d.numbers[1]+'분';break;
 case 'watermelon-seeds':{const seeds=melonSeeds(...d.numbers);assert.equal(seeds.length,d.numbers[0]+d.numbers[1]);assert.ok(seeds.every(s=>((s.x-200)/150)**2+((s.y-25)/133)**2<1));expected=seeds.filter(s=>s.black).length+'개';break;}
 case 'target':assert.equal(new Set(d.numbers).size,[3,4,4][r]);expected=targetPoints(d.numbers).reduce((a,p)=>a+scoreAt(p.x,p.y),0)+'점';break;
 case 'fart-count':expected=d.audio.filter(Boolean).length+'번';assert.ok(d.audio.length*.58<d.seconds);break;
 case 'can-can':case 'dance-dance':if(id==='dance-dance')assert.equal(d.motions.length,[3,5,7][r]);expected=d.motions.map(m=>MOTION_NAMES[m]).join('-');break;
 case 'sprint':expected=(r===0?100-d.numbers[0]:r===1?200-d.numbers[0]-d.numbers[1]:d.numbers[2]-d.numbers[0])+'m';break;
 case 'stepping-stones':expected=d.numbers.map(n=>String(n+1)).join('-');assert.ok(d.numbers.every(n=>n>=0&&n<d.marks[0]));break;
 case 'shapes':assert.equal(d.other.length,[3,6,9][r]);assert.ok(d.tokens.slice(0,-1).every((x,i)=>x===d.other[i%d.other.length]));expected=d.other[(d.tokens.length-1)%d.other.length];break;
 case 'picture-puzzle':expected=Array.from({length:d.numbers.length},(_,i)=>i).map(x=>String(d.numbers.indexOf(x)+1)).join('-');break;
 default:throw Error('No independent solver for '+id);
 }assert.equal(d.solution,expected,id+' solution');}
 assert.equal(c.options[c.answer],expected,id+' round '+r);count++;}
console.log('Independently solved '+count+' rounds across all 20 games.');

for(const score of [10,30,60,100]){const p=targetPoints(Array(7).fill(score));for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)assert.ok(Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)>9,'same-score arrows remain distinct');assert.ok(p.every(v=>scoreAt(v.x,v.y)===score));}
console.log('Target repeated-score separation passed.');

const {swapMotion,raceMotion,performanceBeat,clockRotation,balloonElapsed}=await import(await load('src/gameMotion.ts'));
for(const duration of [5,6,8,11]){
 assert.equal(clockRotation(0,2,duration),0);
 assert.equal(clockRotation(1,duration-3,duration)%360,0);
 assert.equal(clockRotation(1,duration-1,duration),clockRotation(1,duration-3,duration));
 assert.equal(clockRotation(1,1,duration)-clockRotation(1,0,duration),90);
 assert.equal(clockRotation(2,duration,duration)-clockRotation(2,duration-1,duration),90);
}
for(let r=0;r<3;r++){const d=getDesignedRound('balloon-pop',r,42),factor=r===2?1.5:1;for(const e of balloonEvents(d.marks[0],d.numbers,d.seconds)){assert.ok(Math.abs(balloonElapsed(r,e.at/factor)-e.at)<1e-9);assert.ok(e.at/factor+(e.kind==='fly'?.95:.52)/factor<d.seconds);}}
console.log('Clock: round 1 stationary, round 2 stops upright for final three seconds, round 3 rotates through deadline.');
let motionChecks=0;for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b){assert.equal(swapMotion(a,b,0,true).x,a);assert.equal(swapMotion(a,b,1,true).x,b);for(let i=0;i<=100;i++){const p=i/100,u=swapMotion(a,b,p,true),v=swapMotion(b,a,p,false);assert.ok(u.x>=Math.min(a,b)&&u.x<=Math.max(a,b));assert.ok(u.lane>=0&&v.lane<=0);assert.ok(Math.abs(u.x+v.x-a-b)<1e-8);motionChecks++;}}
for(let end=15;end<95;end++){let prev=-1;for(let i=0;i<=100;i++){const p=raceMotion(i/10,10,end);assert.ok(p.position>=prev&&p.position<=end);prev=p.position;motionChecks++;}assert.equal(prev,end);}for(let count=3;count<=7;count++)for(let i=0;i<=100;i++){const b=performanceBeat(i/10,10,count);assert.ok(b.index>=0&&b.index<count&&b.progress>=0&&b.progress<=1);motionChecks++;}console.log('Deterministic action staging: '+motionChecks+' samples passed.');
const {tutorials}=await import(await load('src/tutorialExamples.ts'));assert.deepEqual(Object.keys(tutorials).sort(),BRAIN_GAMES.map(g=>g.id).sort());for(const [id,t] of Object.entries(tutorials)){assert.ok(t.question&&t.action&&t.answer&&t.duration<9,id);if(id!=='rice-thief')assert.ok(t.scene,id);}const ex=tutorials['spot-difference'];assert.equal(ex.scene.tokens.filter((v,i)=>v!==ex.scene.other[i]).length,1);console.log('20 independent tutorial scenes verified.');

const {answerEvidence}=await import(await load('src/gameEngine.ts',{'./roundDesign':designURL}));const {audioPlan}=await import(await load('src/quizAudio.ts'));
let audit=0;for(let pass=0;pass<10;pass++){for(let k=0;k<50;k++){const seed=(Math.imul(pass+1,2654435761)+k*7919)>>>0;for(const {id} of BRAIN_GAMES)for(let r=0;r<3;r++){const c=getChallenge(id,r,seed),d=getDesignedRound(id,r,seed),spec=directAnswer(id,d),e=answerEvidence(id,r,c,d);
 // 1 seed stability; 2 distinct options; 3 answer index; 4 evidence availability;
 // 5 positive time; 6 valid direct keys; 7 complete audio; 8 geometric capacity;
 // 9 difficulty envelope; 10 correct proof derived from the actual question.
 assert.deepEqual(c,getChallenge(id,r,seed),id+' stable');
 assert.equal(new Set(c.options).size,c.options.length);
 assert.ok(c.answer>=0&&c.answer<c.options.length);
 assert.ok(e.length>8&&!e.includes('undefined'),id+' proof');
 assert.ok(c.seconds>=5&&c.seconds<=32);
 if(spec){const input=spec.numeric?String(parseInt(d.solution,10)):d.solution.replaceAll('-','');assert.ok(input.length<=spec.length&&[...input].every(x=>+x>=spec.min&&+x<=spec.max));}
 if(d?.audio)assert.ok(audioPlan(id,d.audio,d.references).duration+.15<c.seconds,id+' full audio');
 if(id==='watermelon-seeds')assert.equal(melonSeeds(...d.numbers).length,d.numbers[0]+d.numbers[1]);
 if(id==='rice-thief'){assert.equal(c.actorCount,[6,8,10][r]);assert.equal(c.swaps.length,[20,39,64][r]);let slot=c.startSlot;for(const [a,b] of c.swaps)slot=slot===a?b:slot===b?a:slot;assert.equal(slot,c.answer);assert.ok(e.endsWith((slot+1)+'번'));}
 else {assert.equal(d.solution,c.options[c.answer]);if(id==='target'){assert.ok(e.endsWith(d.solution));assert.equal(new Set(d.numbers).size,[3,4,4][r]);}if(id==='count-fish')assert.equal(d.solution,[11,14,18][r]+'마리');if(id==='missing-card'&&r===0)assert.equal(d.tokens.length,6);if(id==='dance-dance')assert.equal(d.motions.length,[3,5,7][r]);if(id==='shapes')assert.equal(d.other.length,[3,6,9][r]);if(id==='picture-puzzle')assert.equal(d.numbers.length,[4,5,6][r]);if(id==='number-combo'){assert.equal(d.tokens.length,[5,7,11][r]);assert.equal(spec.length,[5,7,11][r]);assert.equal(d.seconds,10);assert.equal(d.solution,d.tokens.join(''));}}
 audit++;}}console.log('Audit pass '+(pass+1)+'/10: 50 seeds × 20 games × 3 rounds, 10 invariant perspectives');}console.log('Total audited rounds: '+audit);

const {RESULT_DRUM_MS,RESULT_DRUM_END_MS,resultPlan,resultAt,resultKind,resultLocalStart,resultEffect,resultCueFor}=await import(await load('src/resultTimeline.ts'));
let resultChecks=0;
for(let pass=0;pass<10;pass++)for(let teams=1;teams<=12;teams++)for(let mask=0;mask<2**Math.min(teams,5);mask++){
 const kinds=Array.from({length:teams},(_,i)=>resultKind((i+pass)%7!==0,!!(mask&(1<<(i%5))))),wrong=kinds.includes('wrong'),correct=kinds.includes('correct'),plan=resultPlan(wrong,correct),total=RESULT_DRUM_MS+1000+(wrong?2000:0)+(correct?3000:0);
 // 10 review dimensions: order, exact boundaries, no overlaps, group deduplication,
 // absent exclusion, no early O/X, no mixed-team FX, completion, stable clock, reconnect.
 assert.equal(plan[0].stage,'suspense');assert.equal(plan[0].end,RESULT_DRUM_MS);assert.equal(plan[1].stage,'impact');
 assert.equal(plan.at(-1).end,total);assert.equal(resultAt(0,wrong,correct).total,Math.max(total,RESULT_DRUM_END_MS));assert.ok(plan.every((s,i)=>!i||s.start===plan[i-1].end));
 assert.equal(plan.filter(s=>s.stage==='wrong').length,+wrong);assert.equal(plan.filter(s=>s.stage==='win').length,+correct);
 assert.ok(resultAt(RESULT_DRUM_MS-1,wrong,correct).marks===false&&resultAt(RESULT_DRUM_MS,wrong,correct).marks===true);
 for(const s of plan){assert.equal(resultAt(s.start,wrong,correct).stage,s.stage);assert.equal(resultAt(s.end-1,wrong,correct).stage,s.stage);for(const k of kinds){assert.equal(resultEffect(k,s.stage),k==='correct'&&s.stage==='win'?'win':k==='wrong'&&['wrong','win'].includes(s.stage)?'wrong':'none');}assert.equal(resultEffect('absent',s.stage),'none');}
 assert.equal(resultAt(total,wrong,correct).stage,'done');assert.equal(resultAt(Math.max(total,RESULT_DRUM_END_MS),wrong,correct).active,false);assert.equal(resultAt(RESULT_DRUM_END_MS-1,wrong,correct).drumActive,true);assert.equal(resultAt(RESULT_DRUM_END_MS,wrong,correct).drumActive,false);
 const local=resultLocalStart(1000,1100,8000,'scope'+pass,null);assert.equal(local.local,7900);assert.strictEqual(resultLocalStart(1000,1200,8100,'scope'+pass,local),local);
 assert.equal(resultLocalStart(1000,10000,19000,'new',local).local,10000);
 resultChecks++;
}console.log('Result timeline audit: '+resultChecks+' group scenarios across 10 varied passes.');

assert.equal(resultAt(Infinity,true,true).stage,'done');assert.equal(resultAt(-10,true,true).stage,'suspense');assert.equal(resultAt(NaN,true,true).stage,'suspense');assert.deepEqual(resultPlan(false,false).map(s=>s.stage),['suspense','impact']);assert.deepEqual(resultPlan(false,true).map(s=>s.stage),['suspense','impact','win']);assert.deepEqual(resultPlan(true,false).map(s=>s.stage),['suspense','impact','wrong']);

const {riceFrame,revealPlayback}=await import(await load('src/gameMotion.ts'));let parallelChecks=0;
for(let seed=0;seed<100;seed++)for(let r=0;r<3;r++){const c=getChallenge('rice-thief',r,seed),windows=c.swapWindows;assert.equal(windows.length,c.swaps.length);const final=riceFrame(c.actorCount,c.swaps,windows,c.seconds);assert.equal(final.slots.indexOf(c.startSlot),c.answer);assert.equal(final.active.length,0);let max=0;for(let t=0;t<c.seconds;t+=.05){const frame=riceFrame(c.actorCount,c.swaps,windows,t),busy=frame.active.flatMap(x=>x.pair);assert.equal(new Set(busy).size,busy.length);assert.equal(new Set(frame.slots).size,c.actorCount);assert.ok(frame.active.every(x=>x.progress>=0&&x.progress<=1));max=Math.max(max,frame.active.length);parallelChecks++;}assert.equal(max,[2,3,4][r]);}
for(const speed of [false,true])for(const {id} of BRAIN_GAMES){const c=getChallenge(id,2,42),first=revealPlayback(c.seconds,speed,0);assert.equal(first.stage,'slate');assert.equal(revealPlayback(c.seconds,speed,1.2).stage,'replay');assert.equal(revealPlayback(c.seconds,speed,first.total-.01).stage,'proof');assert.equal(revealPlayback(c.seconds,speed,first.total+.01).stage,'ready');assert.equal(revealPlayback(c.seconds,speed,first.total).position,c.seconds);}
console.log('Parallel staggered rice movement: '+parallelChecks+' frames, final identities and automatic reveal boundaries verified.');

const {TRACKS,HOLIDAY_PROFILES,holidayProfile,motionEvent,holidayFile}=await import(await load('src/holidayDesign.ts'));
let holidayChecks=0;
for(let pass=0;pass<10;pass++){
 for(const {id} of BRAIN_GAMES){
  const c=getChallenge(id,pass%3,pass*1777+77),p=holidayProfile(id);
  assert.ok(HOLIDAY_PROFILES[id]);assert.ok(TRACKS[p.track]);assert.ok(!['holidayCalm','holidaySneak','holidayDrama'].includes(p.track)||['ringtone','xylophone'].includes(id),'No subdued BGM for visual/action games: '+id);assert.ok(/^#[0-9a-f]{6}$/i.test(p.color)&&/^#[0-9a-f]{6}$/i.test(p.trim));assert.ok(p.style.length>2);
  const d=getDesignedRound(id,pass%3,pass*1777+77),count=Math.max(d?.tokens?.length||0,d?.numbers?.length||0,d?.motions?.length||0,1);
  let last=-1;for(let t=0;t<c.seconds;t+=.17){const event=motionEvent(id,t,c.seconds,count);if(event){assert.ok(Number.isInteger(event.key)&&event.key>=last);last=event.key;assert.ok(event.cue.length>0);}}
  assert.equal(motionEvent(id,c.seconds,c.seconds,count),null);
  assert.equal(resultEffect('correct','done'),'win');assert.equal(resultEffect('wrong','done'),'wrong');assert.equal(resultEffect('absent','done'),'none');
  assert.equal(revealPlayback(c.seconds,['ringtone','xylophone','fart-count'].includes(id),1000).stage,'ready');
  holidayChecks++;
 }
 console.log('Holiday audit pass '+(pass+1)+'/10: all 20 game profiles, motion cues, result persistence, answer completion');
}
assert.equal(holidayChecks,200);assert.equal(holidayProfile('rice-thief').track,'holidayComic');assert.equal(holidayProfile('spot-difference').track,'holidayTree');assert.equal(holidayProfile('count-fish').track,'holidayRush');console.log('Holiday scenarios checked: '+holidayChecks);

assert.equal(holidayFile('holidayLobby'),'We Wish You');assert.equal(holidayFile('holidayRush'),'Jingle Bells');for(let n=1;n<=7;n++){for(let k=0;k<n;k++)assert.equal(motionEvent('target',.631+k*.35,9,n)?.key,k);assert.equal(motionEvent('target',.64+n*.35,9,n),null);}assert.equal(motionEvent('number-combo',9.99,10,14),null);console.log('Holiday file alias and exact target/digit cue boundaries verified.');

// Result cue routing: preserve the visual schedule and suppress stale settled sounds.
for(const [wrong,correct] of [[false,false],[true,false],[false,true],[true,true]]){const plan=resultPlan(wrong,correct);assert.equal(resultCueFor('TEAM_REVEAL','done'),'teamReveal');for(const segment of plan){const expected={suspense:'resultDrum',impact:null,wrong:'resultWrong',win:'resultWin'}[segment.stage];for(const t of [segment.start,segment.start+400,segment.end-1])assert.equal(resultCueFor('TEAM_CONFIRMED',resultAt(t,wrong,correct).stage),expected);assert.equal(resultCueFor('REVEALED',segment.stage),null);}assert.equal(resultCueFor('TEAM_CONFIRMED',resultAt(plan.at(-1).end,wrong,correct).stage),null);}
console.log('Team reveal and confirmed result cue routing verified for all result groups and late stage entry.');

for(let pass=0;pass<10;pass++){for(let seed=0;seed<50;seed++)for(let r=0;r<3;r++){const d=getDesignedRound('balloon-pop',r,pass*50+seed),events=balloonEvents(d.marks[0],d.numbers,d.seconds);assert.equal(events.length,d.marks[0]);assert.equal(new Set(events.map(e=>e.n)).size,events.length);assert.deepEqual(events.filter(e=>e.kind==='pop').map(e=>e.n),d.numbers);assert.equal(events.filter(e=>e.kind==='fly').length,1);assert.ok(events.every((e,i)=>e.at>=0&&e.at<d.seconds-1&&(i===0||e.at>events[i-1].at)));assert.ok(new Set(events.slice(1).map((e,i)=>(e.at-events[i].at).toFixed(3))).size>1);assert.equal(directAnswer('balloon-pop',d).length,d.numbers.length);}}console.log('Balloon: 10 passes, 1500 seeded rounds; irregular events, flight exclusion and answer length verified.');

/* Seeded options fairness, not a guarantee of perfectly uniform random samples. */
{
 let checks=0;
 for(const {id} of BRAIN_GAMES)for(let round=0;round<3;round++){
   const bins=Array(getChallenge(id,round,0).options.length).fill(0);
   for(let i=0;i<1000;i++){const seed=(Math.imul(i+1,2654435761))>>>0,c=getChallenge(id,round,seed);bins[c.answer]++;checks++;}
   const expected=1000/bins.length;
   assert.ok(bins.every(n=>n>=expected*.55&&n<=expected*1.45),id+' '+round+' answer distribution: '+bins.join(','));
 }
 console.log('Seeded answer distribution: '+checks+' questions across all 60 game/round combinations.');
}
