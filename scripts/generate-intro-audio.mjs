import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
// Existing licensed recordings only: trim, normalize, pan and mix; no MIDI or oscillators.
const rate=32000,seconds=10.8,n=Math.round(rate*seconds),bus=new Float32Array(n*2);
const dir=await mkdtemp(join(tmpdir(),'playroom-orchestra-'));
const mirror='https://raw.githubusercontent.com/Mcamento8/open-game-sfx-index/34bbe8b525b5ceff3804915ea745532af11f6055/audio/';
const oga='https://opengameart.org/sites/default/files/';
const track='https://incompetech.com/music/royalty-free/mp3-royaltyfree/Call%20to%20Adventure.mp3';
async function fetchFile(url,name){let last;for(let i=0;i<3;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'Playroom licensed audio preparation'}});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<100||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Not audio');const path=join(dir,name);await writeFile(path,b);return path;}catch(e){last=e;}}throw Error(url+': '+last);}
function decode(path,max,offset=0){const args=['-v','error','-nostdin','-ss',String(offset),'-i',path,'-t',String(max),'-vn','-ac','2','-ar',String(rate),'-f','f32le','pipe:1'];const b=execFileSync(ffmpeg,args,{maxBuffer:16*1024*1024});assert.ok(b.length>=rate*.05*8,'empty audio '+path);return new Float32Array(b.buffer,b.byteOffset,Math.floor(b.length/4));}
function stats(a){let peak=0,sum=0;for(const v of a){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v;}return {peak,rms:Math.sqrt(sum/a.length)};}
function place(a,start,target,pan=0,fadeIn=.006,fadeOut=.06){const z=stats(a);assert.ok(z.peak>.001,'silent source');const gain=Math.min(target/Math.max(z.rms,.0001),.72/z.peak),frames=Math.floor(a.length/2),offset=Math.round(start*rate);for(let i=0;i<frames&&offset+i<n;i++){const t=i/rate,tail=(frames-i)/rate,env=Math.min(1,t/fadeIn,tail/fadeOut);bus[(offset+i)*2]+=a[i*2]*gain*env*Math.sqrt(1-pan);bus[(offset+i)*2+1]+=a[i*2+1]*gain*env*Math.sqrt(1+pan);}return z;}
try{
 // This is Kevin MacLeod's released orchestra track, not a generated imitation.
 const music=await fetchFile(track,'orchestra.mp3');const score=decode(music,seconds);place(score,0,.14,0,.018,.5);
 const clips=[
 [0.22,'impact-sounds/footstep_wood_000.ogg',.20,.035,-.25],[.47,'impact-sounds/footstep_wood_001.ogg',.20,.035,.22],[.75,'impact-sounds/footstep_wood_002.ogg',.22,.035,-.22],
 [1.12,'impact-sounds/impactBell_heavy_001.ogg',.65,.055,.28],[2.22,'rpg-audio/cloth1.ogg',.48,.045,-.16],
 [3.75,'interface-sounds/glass_003.ogg',.45,.062,.26],[4.25,'interface-sounds/open_002.ogg',.55,.063,-.45],
 [4.7,'interface-sounds/drop_002.ogg',.32,.05,.46],[5.16,'impact-sounds/impactGlass_light_002.ogg',.55,.05,-.38],
 [5.62,'rpg-audio/cloth4.ogg',.45,.045,.4],[6.48,'impact-sounds/footstep_wood_003.ogg',.18,.045,-.23],[6.76,'impact-sounds/footstep_wood_004.ogg',.20,.045,.24],
 [7.15,'interface-sounds/open_004.ogg',.46,.075,.3],[7.60,'sci-fi-sounds/explosionCrunch_002.ogg',.65,.095,0],
 [8.85,'impact-sounds/impactMetal_heavy_002.ogg',.70,.088,0],[9.15,'music-jingles/jingles_HIT04.ogg',1.45,.075,0]];
 const files=await Promise.all(clips.map(async (c,i)=>({c,path:await fetchFile(mirror+c[1],'effect-'+i+'.ogg')})));
 for(const {c,path} of files){const [at,name,dur,gain,pan]=c;place(decode(path,dur),at,gain,pan);console.log('SFX',at,name);}
 // Additional published wind and real crowd/firework audio. If an optional provider is down,
 // use distinct existing CC0 library clips instead; never synthesize replacement sounds.
 const extras=[
 {url:oga+'wind%20woosh%20loop.ogg',fallback:mirror+'sci-fi-sounds/engineCircular_002.ogg',name:'wind.ogg',at:4.16,duration:2.15,gain:.045,pan:-.12},
 {url:oga+'health_restore.wav',fallback:mirror+'impact-sounds/impactBell_heavy_003.ogg',name:'harp.wav',at:3.76,duration:.65,gain:.05,pan:.2},
 {url:oga+'applause_fireworks.mp3',fallback:mirror+'sci-fi-sounds/explosionCrunch_004.ogg',name:'firework.mp3',at:5.14,duration:1.2,gain:.06,pan:.15},
 {url:mirror+'sci-fi-sounds/spaceEngineSmall_001.ogg',fallback:mirror+'sci-fi-sounds/spaceEngineSmall_002.ogg',name:'flight.ogg',at:6.52,duration:1.1,gain:.075,pan:.3}];
 await Promise.all(extras.map(async e=>{let path;try{path=await fetchFile(e.url,e.name);place(decode(path,e.duration),e.at,e.gain,e.pan,.10,.15);console.log('Published SFX',e.name);}catch(err){path=await fetchFile(e.fallback,e.name+'-fallback.ogg');place(decode(path,e.duration),e.at,e.gain,e.pan,.04,.08);console.warn('Source fallback',e.name,String(err));}}));
 const {peak,rms}=stats(bus);assert.ok(rms>.035&&peak>.10,'soundtrack inaudible');const norm=Math.min(1,.94/peak);
 const out=Buffer.alloc(44+n*4);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*4,40);
 for(let i=0;i<bus.length;i++)out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,bus[i]*norm))*32767),44+i*2);
 await mkdir('public/audio/bgm',{recursive:true});await writeFile('public/audio/bgm/intro.wav',out);console.log('Licensed orchestral soundtrack:',seconds+'s',out.length+' bytes',clips.length+' distinct SFX + additional source clips, RMS '+rms.toFixed(3));
}finally{await rm(dir,{recursive:true,force:true});}
