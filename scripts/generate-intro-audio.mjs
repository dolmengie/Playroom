import {mkdir,writeFile} from 'node:fs/promises';
/* Original, deterministic 10.8s score: brass-like chords, percussion and impact sweeps. */
const rate=24000,seconds=10.8,n=Math.round(rate*seconds),mix=new Float32Array(n);
const hz=m=>440*2**((m-69)/12);
function note(start,len,m,amp,kind='brass'){const f=hz(m),off=Math.round(start*rate),count=Math.round(len*rate);for(let i=0;i<count&&off+i<n;i++){const t=i/rate,env=Math.min(1,t/.035)*Math.min(1,(len-t)/.15),p=2*Math.PI*f*t;const v=kind==='bell'?Math.sin(p)+.27*Math.sin(p*2.01)*Math.exp(-t*3):.62*Math.sin(p)+.23*Math.sin(p*2)+.10*Math.sin(p*3)+.05*Math.sin(p*4);mix[off+i]+=amp*env*v;}}
let seed=721;function noise(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296*2-1;}
function hit(start,amp,len=.38){const off=Math.round(start*rate);for(let i=0;i<Math.round(len*rate)&&off+i<n;i++){const t=i/rate;mix[off+i]+=amp*Math.exp(-t*11)*(.82*Math.sin(2*Math.PI*(67*t-24*t*t))+.18*noise());}}
const chords=[[0,[45,52,57,60]],[1.5,[41,48,53,57]],[3.1,[43,50,55,59]],[4.25,[45,52,57,64]],[5.5,[48,55,60,64]],[6.5,[43,50,55,62]],[7.6,[45,52,57,60,64]],[8.85,[45,52,57,60,64,69]]];
for(let j=0;j<chords.length;j++){const [start,notes]=chords[j],end=chords[j+1]?.[0]??10.5;for(const m of notes)note(start,end-start+.06,m,.045);note(start,end-start,notes[0]-12,.07);}
for(const [i,m] of [57,60,64,67,69,67,64,60,62,65,69,71,72,76].entries())note(4.25+i*.225,.36,m,.085,'bell');
for(const t of [0,1.1,2.25,3.75,4.25,4.9,5.55,6.5,7.15,7.6,8.85])hit(t,t===7.6?.42:t===8.85?.29:.13,t>=7.6?.66:.32);
for(let i=Math.round(6.45*rate);i<Math.round(7.6*rate);i++){const t=i/rate-6.45,a=t/1.15;mix[i]+=.10*a*a*(.45*noise()+.55*Math.sin(2*Math.PI*(100*t+180*t*t)));}
for(const [i,m] of [69,72,76,81].entries())note(8.85+i*.12,1.1,m,.07,'bell');
const out=Buffer.alloc(44+n*2);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*2,40);
let peak=0;for(const v of mix)peak=Math.max(peak,Math.abs(v));if(peak<.05)throw Error('Intro score is silent');for(let i=0;i<n;i++){const fade=Math.min(1,i/(rate*.025),(n-i)/(rate*.3));out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,mix[i]*.85/peak*fade))*32767),44+i*2);}
await mkdir('public/audio/bgm',{recursive:true});await writeFile('public/audio/bgm/intro.wav',out);console.log('Original intro audio: '+seconds+'s, '+out.length+' bytes, peak '+peak.toFixed(3));
