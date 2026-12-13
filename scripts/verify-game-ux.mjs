import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync(p,'utf8'))).toString('base64'));
const {GAME_UX,gameUx,inputGuide}=await load('src/gameUx.ts');const {tutorials}=await load('src/tutorialExamples.ts');const {getDesignedRound,directAnswer}=await load('src/roundDesign.ts');const {audioPlan}=await load('src/quizAudio.ts');
const css=readFileSync('src/game-ux.css','utf8'),app=readFileSync('src/App.tsx','utf8'),scenes=readFileSync('src/GameScenes.tsx','utf8');
let count=0;
for(let pass=0;pass<10;pass++){
 for(const id of Object.keys(GAME_UX))for(let round=0;round<3;round++){
  const g=gameUx(id),t=tutorials[id],d=id==='rice-thief'?undefined:getDesignedRound(id,round,1209+pass*31+round),spec=directAnswer(id,d);
  // 10 UX checks: coverage, task, action, response label, example, answer,
  // timing, keypad contract, audio discrimination, shared visual hierarchy.
  assert.equal(Object.keys(GAME_UX).length,20);assert.ok(g[0].length>=8);assert.ok(g[1].includes('제출'));assert.ok(g[2].length>=2);
  assert.ok(t?.question&&t.action);assert.ok(t.answer&&t.duration>0&&t.duration<10.5);
  if(t.audio)assert.ok(audioPlan(id,t.scene.audio,t.scene.references).duration<=t.duration+.1);
  assert.ok(inputGuide(id,spec).includes(g[2]));if(spec?.numeric)assert.ok(inputGuide(id,spec).includes('단위 없이'));if(!spec)assert.ok(inputGuide(id,spec).includes('하나만 선택'));if(spec&&!spec.numeric)assert.ok(inputGuide(id,spec).includes(spec.length+'자리'));
  if(id==='ringtone'){assert.ok(d.references.every(v=>v.length===1&&v[0]>=1&&v[0]<=8));assert.equal(new Set(d.references.map(String)).size,4);}
  if(id==='xylophone')assert.ok(d.references.every(v=>v.length>=3&&v.every(h=>h>=200)));
  assert.ok(css.includes('player-answer-guide')&&css.includes('host-input-guide')&&app.includes('inputGuide(room.gameId')&&scenes.includes('실제 전화벨 비교'));
  count++;
 }console.log('UX contract review '+(pass+1)+'/10: 20 games × 3 rounds, ten checks');
}console.log('UX cases '+count);
