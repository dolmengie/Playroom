import {mkdir,writeFile,stat,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let ffmpeg='ffmpeg';try{execFileSync(ffmpeg,['-version'],{stdio:'ignore'});}catch{ffmpeg=require('@ffmpeg-installer/ffmpeg').path;}
const commit='133b03ff6356b0e9992b114286f264d9b9307ee4';
const names=['Andromeda','Carina','Hydra','Orion','Aquila','Bootes','Lyra','Pegasus'];
const dir='public/audio/ringtones';await mkdir(dir,{recursive:true});
for(const [i,name] of names.entries()){
 const path=dir+'/'+(i+1)+'.f32';
 if((await stat(path).catch(()=>null))?.size===192000)continue;
 const file='data/sounds/ringtones/ogg/'+name+'.ogg';
 let raw;
 for(const url of ['https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/'+commit+'/'+file,'https://android.googlesource.com/platform/frameworks/base/+/'+commit+'/'+file+'?format=TEXT']){
  try{const r=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('HTTP '+r.status);
   const b=Buffer.from(await r.arrayBuffer());raw=url.includes('format=TEXT')?Buffer.from(b.toString('utf8'),'base64'):b;
   if(raw.subarray(0,4).toString()!=='OggS')throw Error('Not Ogg');break;
  }catch(e){raw=undefined;console.warn(name,String(e));}
 }
 assert.ok(raw,'Original ringtone unavailable: '+name);
 const pcm=execFileSync(ffmpeg,['-v','error','-i','pipe:0','-af','silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,apad','-t','2','-ac','1','-ar','24000','-f','f32le','pipe:1'],{input:raw,maxBuffer:1024*1024});
 assert.equal(pcm.length,192000);let peak=0,sum=0;for(let j=0;j<pcm.length;j+=4){const x=pcm.readFloatLE(j);peak=Math.max(peak,Math.abs(x));sum+=x*x;}
 assert.ok(peak>.01,'Silent ringtone '+name);const gain=Math.min(.27/Math.max(Math.sqrt(sum/48000),.001),.93/peak);
 for(let n=0;n<48000;n++){const fade=Math.min(1,n/240,(48000-n)/480);pcm.writeFloatLE(pcm.readFloatLE(n*4)*gain*fade,n*4);}
 await writeFile(path,pcm);console.log('Real Android ringtone:',i+1,name);
}
await writeFile(dir+'/NOTICE.txt','Android Open Source Project ringtone excerpts, from platform/frameworks/base at '+commit+'. Original files: '+names.map(n=>n+'.ogg').join(', ')+'. Trimmed to 2 seconds, mono, level normalized. Source: https://android.googlesource.com/platform/frameworks/base/+/'+commit+'/data/sounds/ringtones/ogg/\n');

let license=await readFile('/usr/share/common-licenses/Apache-2.0','utf8').catch(()=>null);if(!license){const response=await fetch('https://www.apache.org/licenses/LICENSE-2.0.txt',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Ringtone license unavailable');license=await response.text();}await writeFile(dir+'/LICENSE.txt',license);
