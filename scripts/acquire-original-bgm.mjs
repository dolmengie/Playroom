import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
// Byte sizes from the last successful all-original build, run 49451461547.
// Historical hashes are unavailable; exact source, ISRC, size and decode identify candidates.
const tracks={
 holidayLobby:['We Wish You','We Wish you a Merry Christmas','USUAN1100369',5643283],
 holidayShow:['Deck the Halls B','Deck the Halls B','USUAN1100368',10763204],
 holidayComic:['Up on a Housetop','Up on a Housetop','USUAN1100365',2820567],
 holidaySneak:['Dance of the Sugar Plum Fairy','Dance of the Sugar Plum Fairy','USUAN1100625',4800178],
 holidayRush:['Jingle Bells','Jingle Bells','USUAN1100187',5503168],
 holidayCalm:['Deck the Halls A','Deck the Halls A','USUAN1100263',9738607],
 holidayDance:['Dance of the Tuba Plum Fairy',null,'USUAN1900027',2282598],
 holidayDrama:['Sugar Plum Breakdown','Sugar Plum Breakdown','USUAN1100624',1836847],
 holidayTree:['Oh, Christmas Tree','Oh, Christmas Tree','USUAN1100366',2070347]
};
const dir='assets/audio/holiday';await mkdir(dir,{recursive:true});
const manifest={};
const userAgent='Playroom licensed soundtrack preservation (https://github.com/dolmengie/Playroom)';
const results=await Promise.allSettled(Object.entries(tracks).map(async([key,[title,commons,isrc,bytes]])=>{
 const name=commons?commons.replaceAll(' ','_')+'_(ISRC_'+isrc+').mp3':null;
 const hash=name?createHash('md5').update(name).digest('hex'):null;
 const author=['incompetech.com','static.incompetech.com','downloads.incompetech.com','remote.incompetech.com','www.incompetech.com','music.kevin.macleod.incompetech.com'].map(host=>'https://'+host+'/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(title)+'.mp3');
 const urls=[...(name?['https://upload.wikimedia.org/wikipedia/commons/'+hash[0]+'/'+hash.slice(0,2)+'/'+encodeURIComponent(name),'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(name)]:[]),...author];
 const tmp=dir+'/'+key+'.download.mp3';let last;
 for(let pass=0;pass<2;pass++)for(const url of urls){try{
  const r=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':userAgent}});
  if(!r.ok)throw Error('HTTP '+r.status);
  const b=Buffer.from(await r.arrayBuffer());assert.equal(b.length,bytes,key+' differs from last-known original byte count');
  assert.ok(b.subarray(0,3).toString()==='ID3'||b[0]===255&&(b[1]&224)===224,'Invalid MP3');
  await writeFile(tmp,b);
  const decoded=execFileSync(ffmpeg,['-v','error','-nostdin','-i',tmp,'-ac','1','-ar','8000','-f','s16le','pipe:1'],{maxBuffer:16*1024*1024});const duration=decoded.length/16000;
  assert.ok(Number.isFinite(duration)&&duration>=10,key+' invalid duration');
  const pcm=decoded.subarray(0,128000);let power=0;for(let i=0;i+1<pcm.length;i+=2)power+=(pcm.readInt16LE(i)/32768)**2;assert.ok(pcm.length>16000&&Math.sqrt(power/(pcm.length/2))>.008,'Silent recording');
  await writeFile(dir+'/'+key+'.mp3',b);manifest[key]={source:'recording',title:commons||title,isrc,url,duration,bytes,sha256:createHash('sha256').update(b).digest('hex'),license:url.includes('wikimedia')?'CC BY 3.0':'CC BY 4.0'};console.log('Verified original:',key,duration,b.length);await rm(tmp,{force:true});return;
 }catch(e){last=e;console.warn(key,url,e.message);}}
 await rm(tmp,{force:true});throw Error(key+': '+last?.message);
}));
const failed=results.filter(r=>r.status==='rejected');assert.equal(failed.length,0,'Missing exact originals; do not publish: '+failed.map(r=>r.reason.message).join('; '));
await writeFile(dir+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('All nine original recordings acquired and fingerprinted.');
