import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';import {createHash} from 'node:crypto';
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync(p,'utf8'))).toString('base64'));
const {getDesignedRound}=await load('src/roundDesign.ts');const {renderRound,renderTone,AUDIO_RATE,installRingtoneSample,RINGTONE_IDS,installFartSample,FART_TONE_DURATION,FART_SAMPLE_IDS,fartSampleId,ensureFartSample}=await load('src/quizAudio.ts');
import {levelRecordedFart} from './fart-level.mjs';
// Synthetic test fixture is exclusively a limiter regression input, never an audio asset.
const highCrest=Float32Array.from({length:10320},(_,i)=>i===500?1:.105*Math.sin(i*1.23));
const prior=Float32Array.from(highCrest,(x,i)=>x*.94*Math.min(1,i/120,(10319-i)/240));
const rmsOf=a=>Math.sqrt(a.reduce((sum,v)=>sum+v*v,0)/a.length);
assert.ok(rmsOf(prior)<=.12,'Fixture reproduces peak-cap audibility failure');
const repaired=levelRecordedFart(highCrest);assert.ok(repaired.rms>.12&&repaired.peak<=.940001);assert.equal(repaired.processed[0],0);assert.equal(repaired.processed.at(-1),0);assert.ok(repaired.processed.every((v,i)=>v===0||Math.sign(v)===Math.sign(highCrest[i])));assert.throws(()=>levelRecordedFart(new Float32Array(10320)));const signedEdge=highCrest.slice();signedEdge[0]=-.2;signedEdge[10319]=-.3;const fixedEdge=levelRecordedFart(signedEdge);assert.equal(fixedEdge.processed[0],0);assert.equal(fixedEdge.processed.at(-1),0);
const recorded=readFileSync('public/audio/farts/fart.f32'),recordedSource=readFileSync('public/audio/farts/326143-source.mp3'),recordedMeta=JSON.parse(readFileSync('public/audio/farts/manifest.json','utf8'));
assert.equal(recordedMeta.source,'recording');assert.equal(recordedMeta.license,'CC0-1.0');assert.equal(recordedMeta.author,'MacKaffee');assert.equal(recordedMeta.sourceSha256,'33e6db88bea36ff03c5368c636d3eea25be8e0e9408e2c3f483359259aa4aa40');assert.equal(recordedMeta.sourceSha256,createHash('sha256').update(recordedSource).digest('hex'));assert.equal(recordedMeta.sha256,createHash('sha256').update(recorded).digest('hex'));
const recordedPcm=new Float32Array(recorded.buffer.slice(recorded.byteOffset,recorded.byteOffset+recorded.byteLength));assert.throws(()=>renderTone('fart-count',75),/not loaded/);assert.throws(()=>installFartSample(new Float32Array(3)));assert.throws(()=>installFartSample(new Float32Array(10320)));installFartSample(recordedPcm);
assert.equal(recordedPcm.length,AUDIO_RATE*FART_TONE_DURATION);assert.ok(recordedPcm.every(v=>Number.isFinite(v)&&Math.abs(v)<=.940001));assert.ok(rmsOf(recordedPcm)>.12);assert.equal(recordedPcm[0],0);assert.equal(recordedPcm.at(-1),0);assert.ok(Math.abs(rmsOf(recordedPcm)-recordedMeta.rms)<1e-7);assert.deepEqual(renderTone('fart-count',60),recordedPcm);assert.throws(()=>renderTone('fart-count',95),/not loaded/);
const mix=JSON.parse(readFileSync('public/audio/farts/mix-manifest.json','utf8'));
assert.deepEqual(mix.map(m=>m.id),[1,2,3]);
assert.equal(new Set(mix.map(m=>m.sha256)).size,3);
assert.equal(new Set(mix.map(m=>m.sourceSha256)).size,3);
const samples=new Map();
for(const m of mix){
 const bytes=readFileSync('public/audio/farts/'+m.file),source=readFileSync('public/audio/farts/'+m.sourceFile);
 assert.equal(m.license,'CC0-1.0');assert.equal(m.source,'recording');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
 assert.equal(createHash('sha256').update(source).digest('hex'),m.sourceSha256);
 const pcm=new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 assert.equal(pcm.length,AUDIO_RATE*FART_TONE_DURATION);assert.ok(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<=.940001));assert.ok(rmsOf(pcm)>.12);assert.equal(pcm[0],0);assert.equal(pcm.at(-1),0);assert.ok(Math.abs(rmsOf(pcm)-m.rms)<1e-7);samples.set(m.id,pcm);
}
assert.deepEqual(FART_SAMPLE_IDS,[1,2,3]);assert.throws(()=>installFartSample(recordedPcm,4));
const originalFetch=globalThis.fetch,requests=[];
try{
 globalThis.fetch=async path=>{requests.push(path);return path.endsWith('fart-3.f32')?new Response('',{status:404}):new Response(samples.get(2).buffer);};
 await assert.rejects(ensureFartSample(),/unavailable/);
 assert.deepEqual(requests.sort(),['/audio/farts/fart-2.f32','/audio/farts/fart-3.f32']);
 globalThis.fetch=async path=>{assert.equal(path,'/audio/farts/fart-3.f32');return new Response(samples.get(3).buffer);};
 await ensureFartSample();
}finally{globalThis.fetch=originalFetch;}
for(let hz=60;hz<=95;hz++)assert.deepEqual(renderTone('fart-count',hz),samples.get(fartSampleId(hz)));
for(const id of FART_SAMPLE_IDS)assert.equal(Array.from({length:36},(_,i)=>i+60).filter(hz=>fartSampleId(hz)===id).length,12);
assert.deepEqual(renderTone('fart-count',95),samples.get(3));assert.ok(renderTone('fart-count',0).every(x=>x===0));
const slots=[75,0,90,0,62],fartRound=renderRound('fart-count',slots),fartStep=fartRound.plan.steps[0];for(const [i,slot] of slots.entries()){const at=Math.round((fartStep.start+i*fartStep.interval)*AUDIO_RATE);assert.deepEqual(fartRound.pcm.slice(at,at+recordedPcm.length),slot?samples.get(fartSampleId(slot)):new Float32Array(recordedPcm.length));assert.ok(fartRound.pcm.slice(at+recordedPcm.length,at+Math.floor(fartStep.interval*AUDIO_RATE)).every(x=>x===0));}const used=new Set();for(let seed=0;seed<100;seed++)for(let r=0;r<3;r++){const d=getDesignedRound('fart-count',r,seed);assert.equal(d.audio.filter(Boolean).length,parseInt(d.solution,10));for(const hz of d.audio)if(hz)used.add(fartSampleId(hz));const a=renderRound('fart-count',d.audio),b=renderRound('fart-count',d.audio);assert.deepEqual(a.pcm,b.pcm);}
assert.equal(used.size,3);
console.log('Recorded fart source/derivative hashes, rejection of missing or malformed source, count and silence slots verified.');

for(const id of RINGTONE_IDS){const b=readFileSync('public/audio/ringtones/'+id+'.f32');const sample=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));installRingtoneSample(id,sample);assert.ok(sample.some(v=>Math.abs(v)>.2));}
for(let i=1;i<8;i++){const a=renderTone('ringtone',i),b=renderTone('ringtone',i+1);assert.ok(a.some((x,k)=>Math.abs(x-b[k])>.05),'Distinct real ringtone samples');}
let tested=0;for(const id of ['ringtone','xylophone','fart-count'])for(let r=0;r<3;r++){const d=getDesignedRound(id,r),{pcm,plan}=renderRound(id,d.audio,d.references);assert.ok(plan.duration+1<d.seconds,id+' playback duration');assert.ok(pcm.every(Number.isFinite));assert.ok(pcm.every(v=>Math.abs(v)<=1));for(const step of plan.steps){for(const hz of step.tones){if(!hz)continue;const tone=renderTone(id,hz);const rms=Math.sqrt(tone.reduce((a,b)=>a+b*b,0)/tone.length);assert.ok(rms>(id==='ringtone'?.035:.12),id+' audible signal');}const offset=Math.round(step.start*AUDIO_RATE);assert.ok(pcm.subarray(offset,offset+Math.round(step.tones.length*step.interval*AUDIO_RATE)).some(v=>Math.abs(v)>.2));}if(d.references){assert.equal(plan.steps.length,5);assert.deepEqual(plan.steps[4].tones,plan.steps[d.answer].tones);assert.equal(plan.steps[4].label,'문제 음원');}tested++;}console.log('PCM audio verified for '+tested+' rounds: duration, amplitude, reference equality and question signal.');

// Test the actual confirmation audio generator independently of the browser and quiz samples.
const showSound=readFileSync('src/ShowSound.ts','utf8');
const resultCode=showSound.slice(showSound.indexOf('const cueNotes:'),showSound.indexOf('const resultWaveUrls'));
const {cueNotes,renderResultWave}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(resultCode+'\nexport {cueNotes,renderResultWave};')).toString('base64'));
for(const [name,limit,gain] of [['resultImpact',1,.66],['resultWrong',2,.48],['resultWin',3,.19]]){
 const bytes=renderResultWave(cueNotes[name],name!=='resultImpact',gain),view=new DataView(bytes.buffer);
 assert.equal(Buffer.from(bytes.subarray(0,4)).toString(),'RIFF');assert.equal(Buffer.from(bytes.subarray(8,12)).toString(),'WAVE');
 assert.equal(view.getUint32(4,true),bytes.length-8);assert.equal(view.getUint32(40,true),bytes.length-44);
 assert.equal(view.getUint16(20,true),1);assert.equal(view.getUint16(22,true),1);assert.equal(view.getUint16(34,true),16);
 const samples=(bytes.length-44)/2;assert.ok(samples/view.getUint32(24,true)<=limit);
 let peak=0,sum=0;for(let i=44;i<bytes.length;i+=2){const v=view.getInt16(i,true)/32767;peak=Math.max(peak,Math.abs(v));sum+=v*v;}
 assert.ok(peak>.1&&peak<=.921&&Math.sqrt(sum/samples)>.025,name+' audible, bounded PCM');
}
console.log('Three synthetic result confirmation cues: valid PCM WAV, audible signal, bounded peaks and stage-aligned durations.');

// Exhaustive phase / role / pause routing audit for all twenty games.
const {TRACKS,holidayProfile}=await load('src/holidayDesign.ts');const {BRAIN_GAMES}=await load('src/brainGames.ts');
const routeCode=showSound.slice(showSound.indexOf('export function musicFor('),showSound.indexOf('const cueNotes:'));
// Import the exact production function with its real profile dependency, not a duplicate implementation.
const profileUrl='data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/holidayDesign.ts','utf8'))).toString('base64');
const {musicFor,themedTrack}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes('import {holidayProfile} from '+JSON.stringify(profileUrl)+';'+routeCode)).toString('base64'));
let routeChecks=0;for(const {id} of BRAIN_GAMES)for(const phase of ['WAITING','INTRO','MEMORIZE','ANSWERING','REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'])for(const seesGame of [true,false])for(const status of ['PLAYING','PAUSED','ENDED']){
 const expected=!seesGame||status==='PAUSED'?null:status==='ENDED'||phase==='WAITING'?'holidayLobby':['TEAM_REVEAL','TEAM_CONFIRMED'].includes(phase)?'holidayShow':['ringtone','xylophone','fart-count'].includes(id)?null:holidayProfile(id).track;
 const track=musicFor('host',seesGame,id,phase,status);assert.equal(track,expected,id+' '+phase+' '+status);if(track)assert.ok(Object.hasOwn(TRACKS,track));routeChecks++;
 assert.equal(themedTrack(track,'year-end'),expected);
 for(const theme of ['new-year','classic']){
  const mapped=themedTrack(track,theme);
  if(expected===null)assert.equal(mapped,null);
  else assert.ok(['holidaySneak','holidayDance','holidayDrama'].includes(mapped));
 }
}
for(const theme of ['year-end','new-year','classic'])assert.equal(themedTrack('intro',theme),'intro');
assert.equal(new Set(['year-end','new-year','classic'].map(t=>themedTrack('holidayLobby',t))).size,3);
assert.equal(musicFor('welcome',false,null,undefined,undefined),'intro');assert.equal(musicFor('home',false,null,undefined,undefined),'holidayLobby');assert.equal(musicFor('join',false,null,undefined,undefined),'holidayLobby');console.log('BGM route audit: '+routeChecks+' game/phase/role/status cases plus entry stages.');

const drum=readFileSync('assets/audio/result/result-drum.wav'),meta=JSON.parse(readFileSync('assets/audio/result/manifest.json','utf8')),original=readFileSync('assets/audio/result/scheffler-201211-source.mp3');assert.equal(createHash('sha256').update(drum).digest('hex'),meta.sha256);assert.equal(createHash('sha256').update(original).digest('hex'),meta.sourceSha256);assert.equal(meta.audibleSectionPreserved,true);assert.equal(meta.clipStart,2.35);assert.equal(meta.clipEnd,10);assert.equal(drum.toString('ascii',0,4),'RIFF');assert.equal(drum.readUInt32LE(40),drum.length-44);assert.equal((drum.length-44)/2/drum.readUInt32LE(24),7.65);const {RESULT_DRUM_MS,RESULT_DRUM_END_MS}=await load('src/resultTimeline.ts');assert.equal(RESULT_DRUM_MS,meta.cymbalOnsetMs);assert.ok(RESULT_DRUM_END_MS>=meta.duration*1000&&RESULT_DRUM_END_MS-meta.duration*1000<300);let peak=0,power=0;for(let i=44;i<drum.length;i+=2){const x=drum.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(x));power+=x*x;}assert.ok(peak>.1&&peak<=.951&&Math.sqrt(power/((drum.length-44)/2))>.025);console.log('Scheffler audible section verified: 7.65 seconds, bounded levels, SHA-256.');for(const cue of ['countdown','countdownLast','answerTick','answerHurry','answerFinal']){const notes=cueNotes[cue];assert.ok(notes.every(n=>n[2]>=.14));assert.ok(Math.max(...notes.map(n=>n[1]+n[2]))<1);}
console.log('Full recorded drumroll and non-overlapping count cue timings verified.');

// Verify retained onset and decay, rather than only total container duration.
const drumRms=(from,to)=>{let sum=0,n=0;for(let i=44+Math.round(from*24000)*2;i<Math.min(drum.length,44+Math.round(to*24000)*2);i+=2){const x=drum.readInt16LE(i)/32768;sum+=x*x;n++;}return Math.sqrt(sum/Math.max(1,n));};assert.ok(drumRms(0,.2)>.04,'No long leading silence');assert.ok(drumRms(2,3)>.08,'Strong real drum and cymbal passage');assert.ok(drumRms(6,6.2)>0.0005,'Retain quiet natural decay');assert.ok(drumRms(7.45,7.65)<.002,'Only inaudible tail omitted');console.log('Measured onset and retained cymbal decay verified.');

// Independent high-frequency energy measurement around the measured cymbal onset.
let low=0;const bands=[];for(let start=44;start+960<=drum.length;start+=960){let p=0;for(let i=start;i<start+960;i+=2){const x=drum.readInt16LE(i)/32768;low+=.27*(x-low);p+=(x-low)**2;}bands.push(Math.sqrt(p/480));}const hit=RESULT_DRUM_MS/20;assert.ok(bands[hit+1]>bands[hit-2]*3,'Cymbal high-frequency attack at reveal');assert.ok(bands[hit+1]>.1);assert.ok(bands[hit+5]>.08,'Cymbal decay continues after reveal');console.log('Cymbal attack synchronized at '+RESULT_DRUM_MS+'ms; audible tail retained.');
