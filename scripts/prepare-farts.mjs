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
// Vendored CC0 archive bytes: no third-party request is needed at build or runtime.
const additional=[
 {id:2,sourceId:'241000',author:'DSISStudios',title:'Short Fart_01',archive:'fart short.mp3',sourceSha256:'88055e5b0ffaa3fa85bd815aadfca8493e7f222167651270de590659aef69574'},
 {id:3,sourceId:'555418',author:'kuchtaa',title:'Wet Fart',archive:'fart wet.mp3',sourceSha256:'ef9a8bde2d6c4fa25ae2bae84e541249e2ae40d6ae0eb3be37728be332a73c63'}
];
const samples=[{...manifest,id:1,file:'fart.f32',sourceFile:'326143-source.mp3'}];
for(const entry of additional){
 const {id,sourceId,author,title,archive,sourceSha256}=entry;
 const sourceFile=sourceId+'-source.mp3',file='fart-'+id+'.f32';
 const bytes=await readFile(dir+'/'+sourceFile);
 assert.equal(hash(bytes),sourceSha256,'Pinned CC0 archive bytes changed: '+id);
 const decoded=execFileSync(ffmpeg,['-v','error','-i','pipe:0','-ac','1','-ar','24000','-f','f32le','pipe:1'],{input:bytes,maxBuffer:2**20});
 const originalDuration=decoded.length/4/24000;
 assert.ok(originalDuration>.1&&originalDuration<1.5,'Expected short recorded event: '+id+' '+originalDuration);
 let tempo=Math.max(1,originalDuration/.43),filters=[];
 while(tempo>2){filters.push('atempo=2');tempo/=2;}
 filters.push('atempo='+tempo,'apad');
 const output=execFileSync(ffmpeg,['-v','error','-i','pipe:0','-af',filters.join(','),'-t','0.43','-ac','1','-ar','24000','-f','f32le','pipe:1'],{input:bytes,maxBuffer:2**20});
 assert.equal(output.length,10320*4);
 const {processed,rms,peak,gain,initialRms}=levelRecordedFart(Float32Array.from({length:10320},(_,i)=>output.readFloatLE(i*4)));
 for(let i=0;i<10320;i++)output.writeFloatLE(processed[i],i*4);
 assert.ok(rms>.12&&peak<=.940001,'Recorded fart amplitude requirement: '+id);
 await writeFile(dir+'/'+file,output);
 samples.push({id,file,sourceFile,source:'recording',author,title,license:'CC0-1.0',licenseUrl:manifest.licenseUrl,page:'https://freesound.org/people/'+author+'/sounds/'+sourceId+'/',archive:'https://github.com/jonjonsson/SoundMonster/tree/main/Public%20domain',archiveFile:archive,sourceSha256,sha256:hash(output),duration:.43,originalDuration,processing:manifest.processing,rms,peak,gain,initialRms});
}
assert.equal(new Set(samples.map(s=>s.sha256)).size,3);
assert.equal(new Set(samples.map(s=>s.sourceSha256)).size,3);
await writeFile(dir+'/mix-manifest.json',JSON.stringify(samples,null,2)+'\n');
console.log('Three distinct CC0 fart samples:',samples.map(({id,rms,peak,originalDuration})=>({id,rms,peak,originalDuration})));
