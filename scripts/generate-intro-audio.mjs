import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
/* Original amusement-park parade, C major, 150 BPM. Music and Foley are separately mixed
   into the same local PCM file, so a browser seek preserves the picture/sound relationship. */
const rate=32000,seconds=10.8,n=Math.round(rate*seconds),beat=.4,tau=Math.PI*2;
const music=[new Float32Array(n),new Float32Array(n)],fx=[new Float32Array(n),new Float32Array(n)];
const clamp=(x)=>Math.max(0,Math.min(1,x)),hz=m=>440*2**((m-69)/12);
let seed=48271;const noise=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296*2-1;};
function put(bus,i,v,pan=0){if(i<0||i>=n)return;bus[0][i]+=v*Math.sqrt((1-pan)/2);bus[1][i]+=v*Math.sqrt((1+pan)/2);}
function tone(start,len,m,amp,kind='mallet',pan=0,bus=music){const f=hz(m),off=Math.round(start*rate);for(let i=0;i<Math.round(len*rate)&&off+i<n;i++){const t=i/rate,p=tau*f*t,release=clamp((len-t)/.055);let v=0;
 if(kind==='mallet')v=(Math.sin(p)+.31*Math.sin(p*2.01)*Math.exp(-t*15)+.12*Math.sin(p*3.02)*Math.exp(-t*22))*Math.exp(-t*7)*clamp(t/.004);
 else if(kind==='brass')v=(.65*Math.sin(p)+.23*Math.sin(2*p)+.11*Math.sin(3*p)+.05*Math.sin(4*p))*clamp(t/.045)*(1+.045*Math.sin(tau*5*t));
 else if(kind==='reed')v=(.65*Math.sin(p)+.2*Math.sin(3*p)+.09*Math.sin(5*p))*clamp(t/.018)*Math.exp(-t*2.5);
 else if(kind==='bass')v=(Math.sin(p)+.22*Math.sin(2*p))*clamp(t/.009)*Math.exp(-t*4.5);
 else if(kind==='bell')v=(Math.sin(p)+.35*Math.sin(2.005*p)*Math.exp(-t*6)+.13*Math.sin(3.01*p)*Math.exp(-t*11))*clamp(t/.003)*Math.exp(-t*4);
 put(bus,off+i,v*amp*release,pan);}}
function drum(start,kind,amp,bus=music,pan=0){const len=kind==='crash'?.65:kind==='kick'?.22:.17,off=Math.round(start*rate);let prev=0;for(let i=0;i<Math.round(len*rate)&&off+i<n;i++){const t=i/rate,r=noise(),high=r-prev;prev=r;let v=kind==='kick'?Math.sin(tau*(95*t-100*t*t))*Math.exp(-t*22):kind==='snare'?(r*.6+.4*Math.sin(tau*180*t))*Math.exp(-t*25):kind==='clap'?high*Math.exp(-t*32)*(.65+.35*Math.cos(tau*60*t)):high*Math.exp(-t*(kind==='crash'?7:54))*.5;put(bus,off+i,v*amp,pan);}}
function whoosh(start,len,amp,pan0=-.65,pan1=.65){let low=0;const off=Math.round(start*rate);for(let i=0;i<Math.round(len*rate)&&off+i<n;i++){const t=i/rate,x=t/len,r=noise(),k=.04+.48*x;low+=k*(r-low);const env=Math.sin(Math.PI*x)**1.4;put(fx,off+i,(low*.8+(r-low)*.22)*env*amp,pan0+(pan1-pan0)*x);}}
function twinkle(start,base,amp=.075,pan=0){for(const [j,d] of [0,4,7,12].entries())tone(start+j*.045,.32,base+d,amp*(1-j*.12),'bell',pan,fx);}
function step(start,pan){drum(start,'kick',.065,fx,pan);drum(start+.012,'clap',.024,fx,pan);}
function pop(start,amp=.12,pan=0){const len=.17,off=Math.round(start*rate);for(let i=0;i<Math.round(len*rate)&&off+i<n;i++){const t=i/rate;put(fx,off+i,(Math.sin(tau*(430*t-720*t*t))*.8+noise()*.2)*Math.exp(-t*24)*amp,pan);}}
/* Major-key I–IV–V–I, oom-pah bass/chords, playful original melodic phrases. */
const chords=[[48,[60,64,67]],[53,[60,65,69]],[55,[62,67,71]],[48,[60,64,67]],[53,[60,65,69]],[55,[62,67,71]],[48,[60,64,67]]];
for(let i=0;i<26;i++){const t=i*beat;if(t>=10.4)break;const [bass,ch]=chords[Math.min(chords.length-1,Math.floor(i/4))];if(i%2===0){tone(t,.26,bass,.13,'bass',-.12);tone(t+.2,.16,bass+7,.065,'bass',-.1);drum(t,'kick',.11);}else{for(const m of ch)tone(t,.19,m,.046,'reed',.18);drum(t,'snare',.065);drum(t+.035,'clap',.035);}
 for(let j=0;j<2;j++)drum(t+j*.2,'hat',.036,music,j? .4:-.3);}
const melody=[72,76,79,76,74,77,81,77,79,77,74,71,72,76,79,84,81,79,77,81,83,81,79,74,76,79,84,79,77,74,72,76,79,84,86,84,83,79,81,83,84,88,86,84,79,84,88,91];
for(let i=0;i<melody.length;i++){const t=i*.2;if(t>=9.6)break;const m=melody[i],accent=i%4===0;tone(t,accent?.25:.17,m,accent?.105:.077,'mallet',i%2?.13:-.15);if(accent)tone(t,.27,m-12,.05,'brass',.20);if(i%8===6)tone(t,.16,m+12,.027,'bell',.45);}
for(const m of [60,64,67,72,76])tone(9.15,1.3,m,.065,'brass',0);
tone(9.6,.7,84,.075,'bell',.2);tone(9.8,.62,88,.06,'bell',-.2);
/* Frame cues from WelcomeStage: arrive 0–1.1, greet 1.1, bow 2.25,
   present 3.75, orbit 4.25–6.5, run 6.5, leap 7.15, impact 7.6,
   title 7.8, settle 8.85, reveal 9.25. */
whoosh(0,.72,.19,-.85,0);for(const [i,t] of [.22,.43,.65,.86,1.02].entries())step(t,i%2?.15:-.15);
twinkle(1.12,76,.077,-.24);whoosh(2.2,.42,.075,0,-.25);twinkle(3.73,79,.09,.2);
for(const [i,t] of [4.25,4.62,4.99,5.36,5.73].entries()){const pan=i%2?.67:-.67;whoosh(t,.39,.16,-pan,pan);pop(t+.11,.1,pan);twinkle(t+.15,72+[0,4,7,9,12][i],.045,pan);}
whoosh(6.02,.48,.19,.65,-.15);for(const [i,t] of [6.5,6.68,6.87,7.06].entries())step(t,i%2?.25:-.25);
whoosh(6.48,1.12,.29,-.5,.5);pop(7.15,.18,0);whoosh(7.15,.43,.18,.3,0);
drum(7.60,'kick',.36,fx);drum(7.60,'crash',.23,fx);pop(7.61,.19);twinkle(7.62,84,.12);
whoosh(7.80,.85,.20,.6,-.15);for(const [i,m] of [72,76,79,84,88].entries())tone(7.81+i*.095,.37,m,.073,'bell',i*.19-.38,fx);
drum(8.85,'kick',.28,fx);drum(8.85,'crash',.18,fx);pop(8.85,.16);for(const m of [60,64,67,72])tone(8.85,.54,m,.09,'brass',0,fx);
twinkle(9.05,84,.09,.4);twinkle(9.28,79,.075,-.4);twinkle(9.65,84,.065,.1);
const out=Buffer.alloc(44+n*4);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*4,40);
let peak=0;for(let i=0;i<n;i++)for(let c=0;c<2;c++)peak=Math.max(peak,Math.abs(music[c][i]+fx[c][i]));assert.ok(peak>.1,'non-silent music');const gain=.9/peak;
const rms=(bus,t,len)=>{let q=0,k=0;for(let i=Math.round(t*rate);i<Math.min(n,Math.round((t+len)*rate));i++)for(let c=0;c<2;c++){q+=bus[c][i]**2;k++;}return Math.sqrt(q/k);};for(const [t,len] of [[0,1.1],[1.1,1.1],[3.7,.45],[4.25,2],[6.5,1.1],[7.6,.55],[8.85,.5],[9.25,.6]])assert.ok(rms(fx,t,len)>.004,'missing effect at '+t);assert.ok(rms(music,0,10)>.02,'silent backing music');
for(let i=0;i<n;i++){const fade=Math.min(1,i/(rate*.012),(n-i)/(rate*.26));for(let c=0;c<2;c++){const x=(music[c][i]+fx[c][i])*gain*fade;assert.ok(Number.isFinite(x));out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*32767),44+(i*2+c)*2);}}
await mkdir('public/audio/bgm',{recursive:true});await writeFile('public/audio/bgm/intro.wav',out);console.log('Festival intro: '+seconds+'s, stereo, '+out.length+' bytes, music and 8 cue regions verified; peak '+peak.toFixed(3));
