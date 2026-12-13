import {mkdir,writeFile,stat} from 'node:fs/promises';
import './generate-intro-audio.mjs';
import './generate-lobby-fallback.mjs';
const tracks={"holidayLobby":"We Wish You","holidayShow":"Deck the Halls B","holidayComic":"Up on a Housetop","holidaySneak":"Dance of the Sugar Plum Fairy","holidayRush":"Jingle Bells","holidayCalm":"Deck the Halls A","holidayDance":"Dance of the Tuba Plum Fairy","holidayDrama":"Sugar Plum Breakdown","holidayTree":"Oh, Christmas Tree","holidayRap":"Christmas Rap"};
await mkdir('public/audio/bgm',{recursive:true});
await Promise.all(Object.entries(tracks).map(async([key,title])=>{
 const path='public/audio/bgm/'+key+'.mp3';if((await stat(path).catch(()=>null))?.size>10000)return;
 let failure;
 for(let attempt=0;attempt<2;attempt++){try{
  const r=await fetch('https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(title)+'.mp3',{signal:AbortSignal.timeout(attempt?20000:12000),headers:{'User-Agent':'Playroom audio preparation (CC BY 4.0)'}});
  if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());
  if(b.length<10000||(!b.subarray(0,3).equals(Buffer.from('ID3'))&&!(b[0]===255&&(b[1]&224)===224)))throw Error('Not an MP3');
  await writeFile(path,b);console.log('BGM cached:',key,b.length);return;
 }catch(e){failure=e;}}
 console.warn('BGM cache unavailable:',key,failure?.message,'; browser will try author URL.');
}));
