import {mkdir,writeFile,stat,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import './generate-intro-audio.mjs';
import './generate-lobby-fallback.mjs';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
const tracks={
 holidayLobby:['We Wish You','We Wish you a Merry Christmas','USUAN1100369',1],
 holidayShow:['Deck the Halls B','Deck the Halls B','USUAN1100368',1.12],
 holidayComic:['Up on a Housetop','Up on a Housetop','USUAN1100365',1.25],
 holidaySneak:['Dance of the Sugar Plum Fairy',null,'USUAN1100625',.84],
 holidayRush:['Jingle Bells','Jingle Bells','USUAN1100187',1.45],
 holidayCalm:['Deck the Halls A',null,'USUAN1100263',.9],
 holidayDance:['Dance of the Tuba Plum Fairy',null,'USUAN1900027',1.34],
 holidayDrama:['Sugar Plum Breakdown',null,'USUAN1100624',1.05],
 holidayTree:['Oh, Christmas Tree','Oh, Christmas Tree','USUAN1100366',.94]
};
const root='public/audio/bgm';
await mkdir(root,{recursive:true});
const pinned='assets/audio/holiday';
const originals=JSON.parse(await readFile(pinned+'/manifest.json','utf8'));
const manifest={};
const valid=b=>b.length>10000&&(b.subarray(0,3).equals(Buffer.from('ID3'))||(b[0]===255&&(b[1]&224)===224));
function verify(file){
 const b=execFileSync(ffmpeg,['-v','error','-nostdin','-i',file,'-t','8','-ac','1','-ar','8000','-f','s16le','pipe:1'],{maxBuffer:1024*1024});
 assert.ok(b.length>=16000,file+' duration');let power=0;for(let i=0;i+1<b.length;i+=2){const v=b.readInt16LE(i)/32768;power+=v*v;}
 assert.ok(Math.sqrt(power/(b.length/2))>.008,file+' must contain audible audio');
}
for(const [key,[title,mirror,isrc,tempo]] of Object.entries(tracks)){
 const path=root+'/'+key+'.mp3',fallback=root+'/'+key+'-fallback.wav',meta=originals[key];
 assert.equal(meta?.source,'recording',key+' original required');
 assert.equal(meta.isrc,isrc,key+' recording identity');
 const data=await readFile(pinned+'/'+key+'.mp3');assert.ok(valid(data),key+' invalid MP3');assert.equal(data.length,meta.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),meta.sha256,key+' original hash mismatch');
 await writeFile(path,data);verify(path);
 // Backup encodes the same recording, never a substitute melody.
 execFileSync(ffmpeg,['-v','error','-nostdin','-y','-i',path,'-ac','2','-ar','24000','-c:a','libmp3lame','-b:a','64k',root+'/'+key+'-backup.mp3']);verify(root+'/'+key+'-backup.mp3');
 // Legacy WAV fallback path stays present for prior cached clients. Keep below Workers 25 MiB per-asset limit.
 execFileSync(ffmpeg,['-v','error','-nostdin','-y','-i',path,'-ac','1','-ar','16000','-c:a','pcm_s16le',fallback]);verify(fallback);
 manifest[key]=meta;
}
for(const key of Object.keys(tracks))for(const file of [root+'/'+key+'.mp3',root+'/'+key+'-fallback.wav'])assert.ok((await stat(file)).size>10000,file+' must exist');
await writeFile(root+'/bgm-manifest.json',JSON.stringify(manifest,null,2));
console.log('All nine pinned original BGM tracks: SHA-256 and audible decode verified.');

// The selected announcement effect is pinned, not downloaded during builds.
const drumRoot='assets/audio/result',drumMeta=JSON.parse(await readFile(drumRoot+'/manifest.json','utf8')),drumBytes=await readFile(drumRoot+'/result-drum.wav'),drumSource=await readFile(drumRoot+'/scheffler-201211-source.mp3');
assert.ok(drumMeta.audibleSectionPreserved&&drumMeta.clipStart===2.35&&drumMeta.clipEnd===10&&drumMeta.duration===7.65);
assert.equal(createHash('sha256').update(drumSource).digest('hex'),drumMeta.sourceSha256);assert.equal(createHash('sha256').update(drumBytes).digest('hex'),drumMeta.sha256);
await mkdir('public/audio/result',{recursive:true});await writeFile('public/audio/result/result-drum.wav',drumBytes);await writeFile('public/audio/result/manifest.json',JSON.stringify(drumMeta,null,2));
console.log('Selected audible drum recording: 7.65 seconds, SHA-256 verified.');
