import {mkdir,writeFile,mkdtemp,rm,readFile,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {mixAnnouncer,paceAnnouncer,ANNOUNCER_GAP} from './mix-announcer.mjs';
import {createRequire} from 'node:module';
import {stripTypeScriptTypes} from 'node:module';
import {makeIntroEffects,mixIntroCrowd} from './intro-local-effects.mjs';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
// Existing licensed music recordings: trim, normalize, pan and mix. Original local sound effects are mixed separately.
const prelude=3,accent=15.15,rate=32000,seconds=18,n=Math.round(rate*seconds),bus=new Float32Array(n*2);
const dir=await mkdtemp(join(tmpdir(),'playroom-orchestra-'));
const mirror='https://raw.githubusercontent.com/Mcamento8/open-game-sfx-index/34bbe8b525b5ceff3804915ea745532af11f6055/audio/';
const oga='https://opengameart.org/sites/default/files/';
const track='https://www.scottbuckley.com.au/library/wp-content/uploads/2021/04/sb_pathfinder.mp3';
const alternate='https://upload.wikimedia.org/wikipedia/commons/1/11/Scott_Buckley_-_Pathfinder.oga';
async function fetchFile(url,name){let last;for(let i=0;i<3;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'PlayroomAudio/1.0 (licensed game soundtrack; https://github.com/dolmengie/Playroom)'}});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<100||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Not audio');const path=join(dir,name);await writeFile(path,b);return path;}catch(e){last=e;}}throw Error(url+': '+last);}
function decode(path,max,offset=0){const args=['-v','error','-nostdin','-ss',String(offset),'-i',path,'-t',String(max),'-vn','-ac','2','-ar',String(rate),'-f','f32le','pipe:1'];const b=execFileSync(ffmpeg,args,{maxBuffer:16*1024*1024});assert.ok(b.length>=rate*.05*8,'empty audio '+path);return new Float32Array(b.buffer,b.byteOffset,Math.floor(b.length/4));}
function stats(a){let peak=0,sum=0;for(const v of a){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v;}return {peak,rms:Math.sqrt(sum/a.length)};}
function place(a,start,target,pan=0,fadeIn=.006,fadeOut=.06,sourceGain=1){const z=stats(a);assert.ok(z.peak>.001,'silent source');const gain=Math.min(target/Math.max(z.rms,.0001),.72/z.peak)*sourceGain,frames=Math.floor(a.length/2),offset=Math.round(start*rate);for(let i=0;i<frames&&offset+i<n;i++){const t=i/rate,tail=(frames-i)/rate,env=Math.min(1,t/fadeIn,tail/fadeOut);bus[(offset+i)*2]+=a[i*2]*gain*env*Math.sqrt(1-pan);bus[(offset+i)*2+1]+=a[i*2+1]*gain*env*Math.sqrt(1+pan);}return z;}
try{
 // Actual Pathfinder recording; both sources carry the same CC BY 4.0 composition/recording.
 const supplied='assets/audio/pathfinder.mp3';
 let music;if((await stat(supplied).catch(()=>null))?.isFile())music=supplied;else{try{music=await fetchFile(track,'pathfinder.mp3');}catch(e){console.warn('Author download unavailable; using licensed Commons copy',String(e));music=await fetchFile(alternate,'pathfinder.oga');}}
 const selected=true;
 let offset=0;
 if(selected){
  // Analyze the ending of the actual file, not an assumed BPM. Preserve its final strong accent.
  const whole=execFileSync(ffmpeg,['-v','error','-nostdin','-i',music,'-ac','1','-ar','8000','-f','f32le','pipe:1'],{maxBuffer:16*1024*1024});
  const mono=new Float32Array(whole.buffer,whole.byteOffset,Math.floor(whole.length/4)),block=400;const rms=[];
  for(let i=0;i+block<=mono.length;i+=block){let q=0;for(let j=0;j<block;j++)q+=mono[i+j]*mono[i+j];rms.push(Math.sqrt(q/block));}
  const max=Math.max(...rms);let last=rms.length-1;while(last>0&&rms[last]<max*.045)last--;let best=last,weight=-Infinity;
  for(let i=Math.max(5,last-105);i<last;i++){const prior=(rms[i-1]+rms[i-2]+rms[i-3]+rms[i-4])/4;const onset=Math.max(0,rms[i]-prior),recency=(i-(last-105))/105;const score=onset/max*.65+rms[i]/max*.20+recency*.15;if(score>weight&&rms[i]>max*.18){weight=score;best=i;}}
  const hit=best*.05;offset=Math.max(0,hit-accent);assert.ok(offset>90,'Unexpected Pathfinder source length');console.log('Selected Pathfinder finale offset:',offset.toFixed(2),'s; estimated final accent:',(hit-offset).toFixed(2),'s');
 }
 // One continuous original recording, including its preceding phrase. Fade the lead-in only; retain the original finale dynamics.
 const score=decode(music,seconds,offset);place(score,0,.19,0,1.3,.42,.8);

 const energy=[];for(let k=0;k<Math.ceil(seconds*20);k++){let q=0,j=0;for(let i=Math.floor(k*rate*.1);i<Math.min(score.length,Math.floor((k+1)*rate*.1));i++){q+=score[i]*score[i];j++;}energy.push(j?Math.sqrt(q/j):0);}const mx=Math.max(.001,...energy);await mkdir('public/audio/bgm',{recursive:true});await writeFile('public/audio/bgm/intro-cues.json',JSON.stringify({track:'Pathfinder',orchestraGainRatio:.8,selected,offset,prelude,accent,editRate:4/3,energy:energy.map(x=>Math.min(1,x/mx))}));

 // Absolute picture times minus the three-second lead-in, using the existing licensed clips.
 const clips=[
 [-2.65,'interface-sounds/open_002.ogg',.55,.045,-.12],[-1.85,'impact-sounds/impactBell_heavy_001.ogg',.65,.035,.14],[-.35,'rpg-audio/cloth1.ogg',.48,.045,-.12],
 [1.05,'impact-sounds/impactBell_heavy_001.ogg',.65,.045,.28],[2.35,'interface-sounds/glass_003.ogg',.45,.045,-.16],
 [4.6,'interface-sounds/glass_003.ogg',.45,.062,.26],[5.15,'interface-sounds/open_002.ogg',.55,.063,-.45],
 [6.0,'interface-sounds/drop_002.ogg',.32,.05,.46],[7.35,'impact-sounds/impactGlass_light_002.ogg',.55,.05,-.38],
 [7.5,'rpg-audio/cloth4.ogg',.45,.045,.4],[10.15,'interface-sounds/open_004.ogg',.46,.065,.3],
 [13.2,'sci-fi-sounds/engineCircular_002.ogg',1.95,.045,0],[16.0,'sci-fi-sounds/explosionCrunch_002.ogg',.85,.11,0],
 [17.2,'impact-sounds/impactMetal_heavy_002.ogg',.70,.085,0],[17.21,'sci-fi-sounds/explosionCrunch_003.ogg',.65,.075,0]];
 const files=await Promise.all(clips.map(async (c,i)=>({c,path:await fetchFile(mirror+c[1],'effect-'+i+'.ogg')})));
 for(const {c,path} of files){const [at,name,dur,gain,pan]=c;place(decode(path,dur),(at+prelude)*.75,gain,pan);console.log('SFX',at+prelude,name);}
 // Additional published wind and real crowd/firework audio. If an optional provider is down,
 // use distinct existing CC0 library clips instead; never synthesize replacement sounds.
 const extras=[
 {url:oga+'wind%20woosh%20loop.ogg',fallback:mirror+'sci-fi-sounds/engineCircular_002.ogg',name:'wind.ogg',at:9.6,duration:2.15,gain:.045,pan:-.12},
 {url:oga+'health_restore.wav',fallback:mirror+'impact-sounds/impactBell_heavy_003.ogg',name:'harp.wav',at:4.6,duration:.65,gain:.05,pan:.2},
 {url:oga+'applause_fireworks.mp3',fallback:mirror+'sci-fi-sounds/explosionCrunch_004.ogg',name:'firework.mp3',at:17.21,duration:1.8,gain:.07,pan:.15},
 {url:mirror+'sci-fi-sounds/spaceEngineSmall_001.ogg',fallback:mirror+'sci-fi-sounds/spaceEngineSmall_002.ogg',name:'flight.ogg',at:15.8,duration:1.1,gain:.075,pan:.3}];
 await Promise.all(extras.map(async e=>{let path;try{path=await fetchFile(e.url,e.name);place(decode(path,e.duration),(e.at+prelude)*.75,e.gain,e.pan,.10,.15);console.log('Published SFX',e.name);}catch(err){path=await fetchFile(e.fallback,e.name+'-fallback.ogg');place(decode(path,e.duration),(e.at+prelude)*.75,e.gain,e.pan,.04,.08);console.warn('Source fallback',e.name,String(err));}}));
 // Mix original local SFX into the already unlocked soundtrack; no parallel media playback.
 const timing=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(await readFile('src/HeroBlocking.ts','utf8'))).toString('base64'));
 const local=makeIntroEffects(rate,timing.EDIT_RATE,timing.ELECTRIC_STARTS);assert.ok(stats(local).rms>.01&&stats(local).peak<.4,'Local SFX audible and bounded');
 // Public-domain crowd recordings. Their availability never gates the local fallback.
 const crowdSources=[
  ['https://upload.wikimedia.org/wikipedia/commons/a/a8/Clapping_hurray.ogg','clapping-hurray.ogg',12],
  ['https://upload.wikimedia.org/wikipedia/commons/3/32/Sound_Effects_-_Applause_after_a_concert.ogg','concert-applause.ogg',8]];
 const recordings=(await Promise.all(crowdSources.map(async ([url,name,limit])=>{try{
  const path=join(dir,name),res=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{'User-Agent':'PlayroomAudio/1.0 (public domain audio)'}});
  if(!res.ok)throw Error('HTTP '+res.status);await writeFile(path,Buffer.from(await res.arrayBuffer()));
  const audio=decode(path,limit),length=Math.round(2.3*rate)*2;let start=0,best=-1;
  for(let i=0;i+length<=audio.length;i+=Math.round(.25*rate)*2){const rms=stats(audio.subarray(i,i+length)).rms;if(rms>best){best=rms;start=i;}}
  // Preserve the explicitly documented enthusiastic 'yeah' at the end of Clapping hurray.
  if(name==='clapping-hurray.ogg')start=Math.max(0,audio.length-length);
  const clip=audio.subarray(start,Math.min(audio.length,start+length));if(stats(clip).rms<.005)throw Error('Silent crowd recording');return clip;
 }catch(e){console.warn('Crowd recording unavailable; local crowd retained:',name,String(e));return null;}}))).filter(Boolean);
 const crowdMix=mixIntroCrowd(bus,local,rate,timing.EDIT_RATE,recordings);
 assert.ok(crowdMix.addedRms>.075,'Opening crowd must be clearly present');console.log('Opening crowd mix:',crowdMix);
 console.log('Local crowd, charge and synchronized electric SFX:',stats(local));
 // Embed the selected real recording in the same media file as the music.
 // This avoids mobile autoplay restrictions on a second AudioContext/media element.
 const voiceStart=14.61,voicePath='public/audio/brain-survival-announcer.mp3';
 const originalVoice=decode(voicePath,3.1);const voiceStats=stats(originalVoice);const voice=paceAnnouncer(originalVoice,rate),voiceSeconds=voice.length/2/rate;
 assert.ok(voiceSeconds>1&&voiceSeconds<3.1&&voiceStats.rms>.025,'Recorded announcer must be audible');
 const voiceMix=mixAnnouncer(bus,voice,rate,voiceStart);
 assert.ok(voiceMix.addedRms>.035,'Mixed voice must remain audible');
 const cuePath='public/audio/bgm/intro-cues.json';const cueData=JSON.parse(await readFile(cuePath,'utf8'));
 await writeFile(cuePath,JSON.stringify({...cueData,crowd:crowdMix,voice:{start:voiceStart,duration:voiceSeconds,sourceRms:voiceStats.rms,mixed:true,gapSeconds:ANNOUNCER_GAP,...voiceMix}}));
 const {peak,rms}=stats(bus);assert.ok(rms>.035&&peak>.10,'soundtrack inaudible');assert.ok(peak<=.985001,'Mix exceeds headroom');const norm=1;
 const out=Buffer.alloc(44+n*4);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*4,40);
 for(let i=0;i<bus.length;i++)out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,bus[i]*norm))*32767),44+i*2);
 await mkdir('public/audio/bgm',{recursive:true});await mkdir('public/audio/bgm/v21',{recursive:true});await writeFile('public/audio/bgm/v21/intro.wav',out);console.log('Licensed orchestral soundtrack:',seconds+'s',out.length+' bytes',clips.length+' distinct SFX + additional source clips, RMS '+rms.toFixed(3));
}finally{await rm(dir,{recursive:true,force:true});}
