import {mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
const source='https://freesound.org/people/Scheffler/sounds/201211/';
const headers={'User-Agent':'Playroom licensed sound preservation (https://github.com/dolmengie/Playroom)'};
const get=async(url)=>{const r=await fetch(url,{headers,signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r;};
const dir='assets/audio/result';await mkdir(dir,{recursive:true});let pcm,url;
for(const page of [source,'https://freesound.org/s/201211/','https://gigawomp.com/s/drum-roll-please-wav-201211/']){try{
 const html=(await(await get(page)).text()).replaceAll('&amp;','&').replaceAll('\\/','/');const candidates=[...new Set([...html.matchAll(/(?:https?:)?\\?\/[\/]?(?:cdn\.freesound\.org|freesound\.org)\/data\/previews\/201\/201211[^"'\s<>\\]+\.(?:mp3|ogg)/gi)].map(m=>m[0]).map(u=>u.startsWith('//')?'https:'+u:u))].sort((a,b)=>Number(b.includes('-hq'))-Number(a.includes('-hq')));
 console.log('Source',page,'candidate count',candidates.length);
 for(const candidate of candidates){try{const u=new URL(candidate);assert.ok(['cdn.freesound.org','freesound.org'].includes(u.hostname)&&u.pathname.includes('/201211'));const bytes=Buffer.from(await(await get(u.href)).arrayBuffer());assert.ok(bytes.length>20000);await writeFile(dir+'/source.tmp',bytes);const decoded=execFileSync(ffmpeg,['-v','error','-nostdin','-i',dir+'/source.tmp','-ac','1','-ar','24000','-f','s16le','pipe:1'],{maxBuffer:4*1024*1024});assert.ok(Math.abs(decoded.length/48000-12.345)<.5,'Source duration mismatch');pcm=decoded;url=u.href;await writeFile(dir+'/scheffler-201211-original.'+(u.pathname.endsWith('.ogg')?'ogg':'mp3'),bytes);break;}catch(e){console.warn(String(e));}}
 if(pcm)break;
}catch(e){console.warn(String(e));}}
assert.ok(pcm,'Selected recording not acquired; never substitute another sound');
// Select a continuous 1.95s roll immediately before the loud closing cymbal.
// Search first 10 seconds for a sustained window with strong RMS, avoiding the final hit.
const samples=pcm.length/2,frames=46800;let bestStart=0,best=-Infinity;
for(let start=24000;start+frames<=Math.min(samples,240000);start+=1200){let power=0,minimum=1;for(let block=0;block<frames;block+=2400){let sum=0,n=Math.min(2400,frames-block);for(let i=0;i<n;i++){const x=pcm.readInt16LE(2*(start+block+i))/32768;sum+=x*x;}power+=sum;minimum=Math.min(minimum,Math.sqrt(sum/n));}const score=Math.sqrt(power/frames)*.65+minimum*.35;if(score>best){best=score;bestStart=start;}}
const out=Buffer.alloc(44+frames*2);out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(24000,24);out.writeUInt32LE(48000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(frames*2,40);
let peak=0,power=0;for(let i=0;i<frames;i++){const x=pcm.readInt16LE(2*(bestStart+i))/32768;peak=Math.max(peak,Math.abs(x));power+=x*x;}assert.ok(peak>.04&&Math.sqrt(power/frames)>.012,'Recording audible');const gain=Math.min(.95/peak,.20/Math.sqrt(power/frames));for(let i=0;i<frames;i++){const fade=Math.min(1,i/240,(frames-1-i)/600);out.writeInt16LE(Math.round(pcm.readInt16LE(2*(bestStart+i))*gain*fade),44+2*i);}
await writeFile(dir+'/result-drum.wav',out);await writeFile(dir+'/manifest.json',JSON.stringify({title:'Drum Roll Please.wav',author:'Scheffler',license:'CC0-1.0',source,url,clipStart:bestStart/24000,duration:frames/24000,sha256:createHash('sha256').update(out).digest('hex')},null,2)+'\n');await rm(dir+'/source.tmp',{force:true});console.log('Selected recording pinned',url,'clip start',bestStart/24000,'duration',frames/24000);
