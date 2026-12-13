import {mkdir,writeFile} from 'node:fs/promises';
// Original, gentle game-show loop; no borrowed melody. Offline fallback only.
const rate=22050,beat=.36,bars=8,beats=bars*4,n=Math.round(rate*beat*beats),pcm=new Float32Array(n);
const chords=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65],[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]];
function note(m,start,dur,gain,kind){const hz=440*Math.pow(2,(m-69)/12),from=Math.floor(start*rate),count=Math.floor(dur*rate);for(let i=0;i<count;i++){const t=i/rate,env=Math.min(1,t/.012)*Math.pow(Math.max(0,1-t/dur),2),a=2*Math.PI*hz*t;pcm[(from+i)%n]+=gain*env*(Math.sin(a)+(kind?.19:.08)*Math.sin(2*a)+.06*Math.sin(3*a));}}
for(let b=0;b<bars;b++){const c=chords[b];for(let j=0;j<4;j++){note(c[0]-12,(b*4+j)*beat,.32,.11,0);note(c[(j+1)%4]+12,(b*4+j+.5)*beat,.21,.048,1);if(j%2===0)for(const m of c.slice(1))note(m,(b*4+j)*beat,.62,.027,1);}}
const wav=Buffer.alloc(44+n*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),44+i*2);
await mkdir('public/audio/bgm',{recursive:true});await writeFile('public/audio/bgm/lobby-fallback.wav',wav);console.log('Offline original lobby fallback generated:',wav.length);
