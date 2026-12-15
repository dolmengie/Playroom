import {mkdir,writeFile,stat,readFile} from 'node:fs/promises';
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
 holidaySneak:['Dance of the Sugar Plum Fairy',null,null,.84],
 holidayRush:['Jingle Bells','Jingle Bells','USUAN1100187',1.45],
 holidayCalm:['Deck the Halls A',null,null,.9],
 holidayDance:['Dance of the Tuba Plum Fairy',null,null,1.34],
 holidayDrama:['Sugar Plum Breakdown',null,null,1.05],
 holidayTree:['Oh, Christmas Tree','Oh, Christmas Tree','USUAN1100366',.94]
};
const root='public/audio/bgm';
await mkdir(root,{recursive:true});
const previous=await readFile(root+'/bgm-manifest.json','utf8').then(JSON.parse).catch(()=>({}));
const manifest={};
const valid=b=>b.length>10000&&(b.subarray(0,3).equals(Buffer.from('ID3'))||(b[0]===255&&(b[1]&224)===224));
function verify(file){
 const b=execFileSync(ffmpeg,['-v','error','-nostdin','-i',file,'-t','8','-ac','1','-ar','8000','-f','s16le','pipe:1'],{maxBuffer:1024*1024});
 assert.ok(b.length>=16000,file+' duration');let power=0;for(let i=0;i+1<b.length;i+=2){const v=b.readInt16LE(i)/32768;power+=v*v;}
 assert.ok(Math.sqrt(power/(b.length/2))>.008,file+' must contain audible audio');
}
await Promise.all(Object.entries(tracks).map(async([key,[title,mirror,isrc,tempo]])=>{
 const path=root+'/'+key+'.mp3',fallback=root+'/'+key+'-fallback.wav';
 execFileSync(ffmpeg,['-v','error','-nostdin','-y','-i',root+'/lobby-fallback.wav','-af','atempo='+tempo+',volume=2.5,alimiter=limit=0.90','-c:a','pcm_s16le',fallback]);verify(fallback);
 const cached=await readFile(path).catch(()=>null);
 if(cached&&valid(cached)&&previous[key]?.source==='recording'){try{verify(path);manifest[key]=previous[key];return;}catch{}}
 const urls=[...(mirror?['https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(mirror.replaceAll(' ','_')+'_(ISRC_'+isrc+').mp3')]:[]),'https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(title)+'.mp3'];
 let failure;
 for(const url of urls){try{
  const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'User-Agent':'Playroom audio preparation (CC BY 4.0)'}});
  if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(!valid(b))throw Error('Not an MP3');
  await writeFile(path,b);verify(path);manifest[key]={source:'recording',url};console.log('BGM cached:',key,b.length);return;
 }catch(e){failure=e;}}
 execFileSync(ffmpeg,['-v','error','-nostdin','-y','-i',fallback,'-c:a','libmp3lame','-b:a','96k',path]);verify(path);
 manifest[key]={source:'original-fallback'};console.warn('BGM recording unavailable:',key,failure?.message,'; bundled original fallback installed.');
}));
for(const key of Object.keys(tracks))for(const file of [root+'/'+key+'.mp3',root+'/'+key+'-fallback.wav'])assert.ok((await stat(file)).size>10000,file+' must exist');
await writeFile(root+'/bgm-manifest.json',JSON.stringify(manifest,null,2));
console.log('All nine BGM tracks and local fallbacks: decoded audio and signal verified.');
