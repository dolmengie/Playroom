import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';
const load=async(p,replacements={})=>{let c=stripTypeScriptTypes(readFileSync(p,'utf8'));for(const [k,v] of Object.entries(replacements))c=c.replaceAll("'"+k+"'",JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(c).toString('base64');};
const designURL=await load('src/roundDesign.ts');const {getDesignedRound,directAnswer,MOTION_NAMES}=await import(designURL);const {getChallenge,answerEvidence}=await import(await load('src/gameEngine.ts',{'./roundDesign':designURL}));
const {GAME_UX,gameUx,inputGuide,validAnswerInput,inputProgress,optionText,displaySolution}=await import(await load('src/gameUx.ts'));const {tutorials}=await import(await load('src/tutorialExamples.ts'));const {audioPlan}=await import(await load('src/quizAudio.ts'));const {briefingSeconds,briefingAt}=await import(await load('src/briefingTimeline.ts'));const {revealPlayback}=await import(await load('src/gameMotion.ts'));
const css=readFileSync('src/game-ux.css','utf8'),app=readFileSync('src/App.tsx','utf8'),scenes=readFileSync('src/GameScenes.tsx','utf8'),controls=readFileSync('src/RoundExperience.tsx','utf8');

const names=['rice-thief','spot-difference','missing-card','night-visitor','balloon-pop','count-fish','ringtone','number-combo','clock','watermelon-seeds','target','xylophone','fart-count','can-can','sprint','stepping-stones','dance-dance','shapes','picture-puzzle','who-is-it'];
const mascotSource=readFileSync('src/Character.tsx','utf8'),backdropSource=readFileSync('src/GamePresentation.tsx','utf8');for(const id of names){assert.ok(mascotSource.includes("'"+id+"':["),'Game-specific actor '+id);assert.ok(backdropSource.includes("'"+id+"':["),'Game-specific background '+id);}console.log('20 game-specific showcase and backdrop mappings verified.');

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const isAudio=id=>['ringtone','xylophone','fart-count'].includes(id);
const numericIds=['spot-difference','count-fish','watermelon-seeds','target','fart-count','sprint'];
const sequenceIds=['balloon-pop','number-combo','stepping-stones','picture-puzzle'];
const retain=['clock','shapes','night-visitor','who-is-it'];
function expected(id,d,r){
 const t=d.tokens||[],n=d.numbers||[],m=d.motions||[];
 switch(id){
 case 'rice-thief':{let slot=d.startSlot;for(const [x,y] of d.swaps)slot=slot===x?y:slot===y?x:slot;return (slot+1)+'번 종범이';}
 case 'spot-difference':return t.filter((x,i)=>x!==d.other[i]).length+'개';
 case 'missing-card':return t[d.marks[0]];
 case 'night-visitor':case 'who-is-it':{const keys=['모자 색','배지','소품'];const matches=t.map((v,i)=>({row:v.split('|'),i})).filter(x=>d.clues.every(c=>{const [key,value]=c.split(': '),v=x.row[keys.indexOf(key)];return value.endsWith(' 아님')?v!==value.slice(0,-3):v===value;}));assert.equal(matches.length,1);return d.labels[matches[0].i];}
 case 'balloon-pop':return n.join('');
 case 'count-fish':return t.filter(x=>r===0||x===(r===1?'blue':'puffer')).length+'마리';
 case 'ringtone':case 'xylophone':return (d.references.findIndex(x=>same(x,d.audio))+1)+'번';
 case 'number-combo':return t.join('');
 case 'clock':return n[0]+'시 '+n[1]+'분';
 case 'watermelon-seeds':return n[0]+'개';
 case 'target':return n.reduce((a,b)=>a+b,0)+'점';
 case 'fart-count':return d.audio.filter(Boolean).length+'번';
 case 'can-can':case 'dance-dance':return m.map(x=>MOTION_NAMES[x]).join('-');
 case 'sprint':return (r===0?100-n[0]:r===1?200-n[0]-n[1]:n[2]-n[0])+'m';
 case 'stepping-stones':return n.map(x=>x+1).join('-');
 case 'shapes':return d.other[(t.length-1)%d.other.length];
 case 'picture-puzzle':return n.map((_,i)=>n.indexOf(i)+1).join('-');
 }
}
function sampleMatches(id,t){
 if(id==='rice-thief')return t.answer==='3번';
 const d=t.scene,correct=expected(id,d,0),a=t.answer.split(' (')[0];
 if(id==='shapes')return a.startsWith(correct);
 if(id==='balloon-pop'||id==='number-combo')return a.replaceAll(' → ','')===correct;
 if(['stepping-stones','picture-puzzle','can-can','dance-dance'].includes(id))return a.replaceAll(' → ','-')===correct;
 return a===correct;
}
const criteria=[
 'catalog coverage','prompt clarity','observation and action','independent tutorial','tutorial answer consistency',
 'choice uniqueness','valid answer index','independent actual answer','input mode','valid input acceptance',
 'invalid input rejection','input guidance and progress','choice presentation','answer display and proof','question timing',
 'audio distinction and timing','briefing phase order','replay timing','role and clue layout contract','readability and accessibility contract'
];
let cases=0,checks=0;
for(let pass=0;pass<10;pass++){
 for(const id of names)for(let round=0;round<3;round++){
  const seed=(1209+pass*7919+round*31)>>>0,c=getChallenge(id,round,seed),d=getDesignedRound(id,round,seed),spec=directAnswer(id,d),g=gameUx(id),t=tutorials[id],answer=c.options[c.answer],value=spec?(spec.numeric?String(parseInt(answer,10)):answer.replaceAll('-','')):'';
  const verify=[
   ()=>Object.keys(GAME_UX).length===20&&Object.keys(tutorials).length===20&&names.every(x=>GAME_UX[x]&&tutorials[x]),
   ()=>c.prompt.length>=5&&c.prompt.length<=85&&c.instruction.length>=8&&c.instruction.length<=120,
   ()=>g[0].length>=8&&g[1].includes('제출')&&g[2].length>=2,
   ()=>!!t.question&&!!t.action&&t.duration>0&&t.duration<9&&(id==='rice-thief'||!!t.scene),
   ()=>sampleMatches(id,t),
   ()=>c.options.length===(id==='rice-thief'?[6,8,10][round]:4)&&new Set(c.options).size===c.options.length,
   ()=>Number.isInteger(c.answer)&&c.answer>=0&&c.answer<c.options.length,
   ()=>answer===expected(id,id==='rice-thief'?c:d,round),
   ()=>!!spec===(numericIds.includes(id)||sequenceIds.includes(id))&&(!spec||!!spec.numeric===numericIds.includes(id)),
   ()=>!spec||validAnswerInput(value,spec),
   ()=>!spec||(!validAnswerInput('',spec)&&!validAnswerInput('a',spec)&&!validAnswerInput('9'.repeat(spec.length+1),spec)&&(!spec.unique||!validAnswerInput(String(spec.min).repeat(Math.max(2,spec.length)),spec))),
   ()=>inputGuide(id,spec).includes(g[2])&&(!spec?inputGuide(id,spec).includes('하나만 선택'):spec.numeric?inputGuide(id,spec).includes('단위 없이'):inputGuide(id,spec).includes(spec.length+'자리')&&inputProgress(value,spec)===spec.length+' / '+spec.length+'자리'),
   ()=>c.options.every(v=>['can-can','dance-dance'].includes(id)?optionText(id,v).replaceAll(' → ','-')===v:optionText(id,v)===v),
   ()=>displaySolution(id,answer).length>=answer.length&&answerEvidence(id,round,c,d).length>8&&!answerEvidence(id,round,c,d).includes('undefined'),
   ()=>c.seconds>=5&&c.seconds<=32&&same(c,getChallenge(id,round,seed)),
   ()=>{if(!isAudio(id))return !d?.audio;if(!d?.audio||audioPlan(id,d.audio,d.references).duration+.15>=c.seconds||audioPlan(id,t.scene.audio,t.scene.references).duration>t.duration+.1)return false;if(id==='fart-count')return !d.references;const match=d.references.filter(v=>same(v,d.audio));return match.length===1&&d.references.length===4&&(id==='ringtone'?d.references.every(v=>v.length===1&&v[0]>=1&&v[0]<=8):d.references.every(v=>v.length>=3&&v.every(h=>h>=200)));},
   ()=>{const total=briefingSeconds(round);return briefingAt(total,total).stage===(round?'start':'explain')&&briefingAt(total,1).stage==='start'&&(round>0||briefingAt(total,total-4).stage==='demo');},
   ()=>{const first=revealPlayback(c.seconds,isAudio(id),0),last=revealPlayback(c.seconds,isAudio(id),first.total+.01);return first.stage==='slate'&&last.stage==='ready'&&last.position===c.seconds&&last.speed===(isAudio(id)?1:2);},
   ()=>app.includes('ParticipantBriefing room={room}')&&app.includes('data-input-type={direct?')&&retain.every(x=>app.includes("'"+x+"'"))&&css.includes('data-retain-clues="true"')&&scenes.includes('motion-proof-card')&&scenes.includes('data-reveal={reveal}'),
   ()=>css.includes('focus-visible')&&css.includes('prefers-reduced-motion')&&css.includes('font-size:clamp(18px,4.6vmin,30px)!important')&&css.includes('max-height:520px')&&controls.includes('aria-label="마지막 번호 지우기"')&&app.includes('aria-pressed={selected===i}')
  ];
  assert.equal(verify.length,criteria.length);
  for(let i=0;i<verify.length;i++){assert.ok(verify[i](),id+' R'+(round+1)+' / '+criteria[i]);checks++;}
  cases++;
 }console.log('UX20 pass '+(pass+1)+'/10: 20 games × 3 rounds × 20 code/data checks');
}
console.log('UX20 cases: '+cases+', checks: '+checks+' (not browser visual inspections)');

// Age-inclusive observation budget and gentler first target round.
// Independent constants in the test ensure both fixed and seeded regressions fail closed.
const geometryURL=await load('src/sceneGeometry.ts'),audioURL=await load('src/quizAudio.ts');
const {targetPoints,scoreAt}=await import(geometryURL);
const {countProofPlan,countProofFrame}=await import(await load('src/countProof.ts',{'./sceneGeometry':geometryURL,'./quizAudio':audioURL}));
let pacingCases=0;
for(let pass=0;pass<10;pass++){
 const seeds=Array.from({length:50},(_,i)=>(Math.imul(pass*50+i+1,2654435761))>>>0);
 if(pass===0)seeds.unshift(undefined);
 for(const seed of seeds)for(let r=0;r<3;r++){
  const p=getDesignedRound('picture-puzzle',r,seed),pc=getChallenge('picture-puzzle',r,seed);
  const lengths=[4,5,6],times=[11,11,11],arrowCounts=[3,6,7];
  assert.equal(p.seconds,times[r],'Puzzle observation budget');assert.equal(pc.seconds,times[r],'Challenge observation budget');
  assert.equal(p.numbers.length,lengths[r]);assert.deepEqual([...p.numbers].sort((a,b)=>a-b),Array.from({length:lengths[r]},(_,i)=>i));
  const sequence=p.numbers.map((_,i)=>p.numbers.indexOf(i)+1);
  assert.equal(pc.options[pc.answer],sequence.join('-'));assert.ok(validAnswerInput(sequence.join(''),directAnswer('picture-puzzle',p)));
  assert.equal(answerEvidence('picture-puzzle',r,pc,p),'원본을 위에서 아래로 복원: '+sequence.join(' → '));
  const t=getDesignedRound('target',r,seed),tc=getChallenge('target',r,seed);
  assert.equal(t.numbers.length,arrowCounts[r],'Target arrows by round');assert.equal(tc.seconds,[9,7,6][r]);
  const points=targetPoints(t.numbers);assert.equal(points.length,arrowCounts[r]);assert.equal(new Set(points.map(({x,y})=>x+','+y)).size,arrowCounts[r]);assert.deepEqual(points.map(({x,y})=>scoreAt(x,y)),t.numbers);
  const total=points.reduce((sum,{x,y})=>sum+scoreAt(x,y),0);
  assert.equal(tc.options[tc.answer],total+'점');assert.ok(validAnswerInput(String(total),directAnswer('target',t)));
  assert.equal(answerEvidence('target',r,tc,t),t.numbers.join(' + ')+' = '+total+'점');
  const proof=countProofPlan('target',r,t);assert.equal(proof.steps.length,arrowCounts[r]);assert.deepEqual(proof.steps.map(s=>s.value),t.numbers);
  assert.equal(countProofFrame(proof,Infinity).total,total);assert.equal(countProofFrame(proof,Infinity).marks.size,arrowCounts[r]);
  pacingCases+=2;
 }
 console.log('Pacing contract '+(pass+1)+'/10: fixed/seeded puzzle timing, exact target arrow count, geometry, answers and proof');
}
assert.equal(pacingCases,3006);console.log('Pacing regression cases: '+pacingCases);
