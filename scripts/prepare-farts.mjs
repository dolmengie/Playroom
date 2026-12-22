import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {levelRecordedFart} from './fart-level.mjs';
const require=createRequire(import.meta.url);
const source='https://cdn.freesound.org/previews/326/326143_4609779-lq.mp3';
const page='https://freesound.org/people/MacKaffee/sounds/326143/';
const dir='public/audio/farts';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sourceSha='33e6db88bea36ff03c5368c636d3eea25be8e0e9408e2c3f483359259aa4aa40';
await mkdir(dir,{recursive:true});
let raw=await readFile(dir+'/326143-source.mp3').catch(()=>null);
if(!raw){
 const response=await fetch(source,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'Playroom-asset-preparation/1.0'}});
 assert.ok(response.ok,'Recorded fart download failed: '+response.status);
 raw=Buffer.from(await response.arrayBuffer());
}
assert.equal(hash(raw),sourceSha,'Pinned CC0 recording bytes changed');
assert.ok(raw.length>1000&&raw.length<500000&& (raw.subarray(0,3).toString()==='ID3'||raw[0]===255&&(raw[1]&224)===224),'Expected official MP3 preview');
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
const original=execFileSync(ffmpeg,['-v','error','-i','pipe:0','-ac','1','-ar','24000','-f','f32le','pipe:1'],{input:raw,maxBuffer:2**20});
const duration=original.length/4/24000;
assert.ok(duration>.43&&duration<.8,'Expected a short single recorded event: '+duration);
const pcm=execFileSync(ffmpeg,['-v','error','-i','pipe:0','-af','atempo='+Math.max(1,duration/.43)+',apad','-t','0.43','-ac','1','-ar','24000','-f','f32le','pipe:1'],{input:raw,maxBuffer:2**20});
assert.equal(pcm.length,10320*4);
const {processed,rms,peak,gain,initialRms}=levelRecordedFart(Float32Array.from({length:10320},(_,i)=>pcm.readFloatLE(i*4)));
for(let i=0;i<10320;i++)pcm.writeFloatLE(processed[i],i*4);
assert.ok(rms>.12&&peak<=.940001,'Recorded fart amplitude requirement');
const manifest={source:'recording',author:'MacKaffee',title:'Fart',license:'CC0-1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',page,download:source,sourceSha256:hash(raw),sha256:hash(pcm),duration:.43,originalDuration:duration,processing:'mono 24 kHz, tempo-adjusted to fit one slot, edge-faded, peak-bounded normalization with conditional soft knee',rms,peak,gain,initialRms};
await writeFile(dir+'/326143-source.mp3',raw);
await writeFile(dir+'/fart.f32',pcm);
await writeFile(dir+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Recorded fart asset:',JSON.stringify(manifest),'RMS',rms);
