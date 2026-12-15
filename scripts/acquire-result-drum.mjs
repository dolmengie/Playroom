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
const dir='assets/audio/result';await mkdir(dir,{recursive:true});let pcm,url,original;
const direct='https://albedoarlee2.ca/wp-content/uploads/2025/11/drum-roll-please-6921.mp3';
const candidates=['https://cdn.freesound.org/previews/201/201211_78957-hq.mp3','https://cdn.freesound.org/data/previews/201/201211_78957-hq.mp3','https://freesound.org/data/previews/201/201211_78957-hq.mp3','https://raw.githubusercontent.com/uh-oh-man/soundpad-web/a2ab8a3fc719920fe06f391b6879c94b1f967c26/web/public/demo/drum-roll.mp3',direct];
for(const page of [source,'https://pixabay.com/sound-effects/musical-drum-roll-please-6921/']){try{
 const html=(await(await get(page)).text()).replaceAll('&amp;','&').replaceAll('\\/','/');
 for(const m of html.matchAll(/https:\/\/(?:cdn\.freesound\.org|freesound\.org)\/data\/previews\/201\/201211[^"'\s<>\\]+\.(?:mp3|ogg)/gi))candidates.unshift(m[0]);
 for(const m of html.matchAll(/https:\/\/cdn\.pixabay\.com\/[^"'\s<>\\]+drum-roll-please-6921\.mp3(?:\?[^"'\s<>\\]*)?/gi))candidates.unshift(m[0]);
}catch(e){console.warn(String(e));}}
for(const candidate of [...new Set(candidates)]){try{
 const bytes=Buffer.from(await(await get(candidate)).arrayBuffer());assert.ok(bytes.length>20000,'Invalid audio length');await writeFile(dir+'/source.tmp',bytes);
 const decoded=execFileSync(ffmpeg,['-v','error','-nostdin','-i',dir+'/source.tmp','-ac','1','-ar','24000','-f','s16le','pipe:1'],{maxBuffer:4*1024*1024});
 assert.ok(Math.abs(decoded.length/48000-12.345)<.5,'Selected source duration mismatch');pcm=decoded;url=candidate;original=bytes;break;
}catch(e){console.warn(String(e));}}
assert.ok(pcm,'Selected recording not acquired; never substitute another sound');
// Preserve every decoded frame, including the cymbal and its natural decay.
const frames=pcm.length/2;const out=Buffer.alloc(44+pcm.length);out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(24000,24);out.writeUInt32LE(48000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(pcm.length,40);
let peak=0,power=0;for(let i=0;i<frames;i++){const x=pcm.readInt16LE(2*i)/32768;peak=Math.max(peak,Math.abs(x));power+=x*x;}
assert.ok(peak>.04&&Math.sqrt(power/frames)>.012,'Recording audible');const gain=Math.min(.95/peak,.20/Math.sqrt(power/frames));for(let i=0;i<frames;i++)out.writeInt16LE(Math.round(pcm.readInt16LE(2*i)*gain),44+2*i);
const duration=frames/24000;
await writeFile(dir+'/scheffler-201211-source.'+(url.includes('.ogg')?'ogg':'mp3'),original);
await writeFile(dir+'/result-drum.wav',out);await writeFile(dir+'/manifest.json',JSON.stringify({title:'Drum Roll Please.wav',author:'Scheffler',license:'CC0-1.0',source,alternateSource:'https://pixabay.com/sound-effects/musical-drum-roll-please-6921/',url,clipStart:0,duration,sourceSha256:createHash('sha256').update(original).digest('hex'),sha256:createHash('sha256').update(out).digest('hex'),complete:true},null,2)+'\n');await rm(dir+'/source.tmp',{force:true});console.log('Selected full recording pinned',url,'duration',duration);
