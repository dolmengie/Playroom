import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
// Check generated dist files, not the source tree or a SPA response that can hide a 404.
const files=new Set();
const add=path=>files.add(path.replace(/^\//,''));
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
for(const source of walk('src').filter(p=>/\.(tsx?|css)$/.test(p))){
 for(const match of readFileSync(source,'utf8').matchAll(/\/(?:audio|characters|images)\/[A-Za-z0-9_./-]+\.(?:mp3|wav|f32|json|webp|svg|png|jpg|jpeg)(?![A-Za-z0-9])/g))add(match[0]);
}
const character='characters/jongbeom';
const manifest=JSON.parse(readFileSync('dist/'+character+'/manifest.json','utf8'));
add(character+'/manifest.json');add(character+'/'+manifest.motions);
for(const [group,names] of Object.entries(manifest.assets))for(const name of names)add(character+'/'+group+'/'+name);
for(const face of manifest.faces)add(character+'/faces/'+face+'.webp');
const {TRACKS}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('src/holidayDesign.ts','utf8'))).toString('base64'));
const music=JSON.parse(readFileSync('dist/audio/bgm/bgm-manifest.json','utf8'));
add('audio/bgm/bgm-manifest.json');
for(const key of Object.keys(TRACKS)){assert.equal(music[key]?.source,'recording',key+' original required');add('audio/bgm/'+key+'.mp3');add('audio/bgm/'+key+'-backup.mp3');add('audio/bgm/'+key+'-fallback.wav');const primary=readFileSync('dist/audio/bgm/'+key+'.mp3');assert.equal(primary.length,music[key].bytes);assert.equal(createHash('sha256').update(primary).digest('hex'),music[key].sha256,key+' published recording hash');}
for(let n=1;n<=8;n++){const path='audio/ringtones/'+n+'.f32';add(path);assert.equal(statSync('dist/'+path).size,24000*2*4,path+' PCM size');}
for(const path of ['audio/farts/fart.f32','audio/farts/326143-source.mp3','audio/farts/manifest.json'])add(path);const fartMeta=JSON.parse(readFileSync('dist/audio/farts/manifest.json','utf8'));assert.equal(fartMeta.license,'CC0-1.0');assert.equal(fartMeta.source,'recording');assert.equal(statSync('dist/audio/farts/fart.f32').size,10320*4);assert.equal(createHash('sha256').update(readFileSync('dist/audio/farts/fart.f32')).digest('hex'),fartMeta.sha256);assert.equal(createHash('sha256').update(readFileSync('dist/audio/farts/326143-source.mp3')).digest('hex'),fartMeta.sourceSha256);
add('audio/farts/mix-manifest.json');
const mix=JSON.parse(readFileSync('dist/audio/farts/mix-manifest.json','utf8'));
assert.deepEqual(mix.map(m=>m.id),[1,2,3]);assert.equal(new Set(mix.map(m=>m.sha256)).size,3);assert.equal(new Set(mix.map(m=>m.sourceSha256)).size,3);
for(const m of mix){assert.equal(m.license,'CC0-1.0');assert.equal(m.source,'recording');const path='audio/farts/'+m.file,source='audio/farts/'+m.sourceFile;add(path);add(source);assert.equal(statSync('dist/'+path).size,10320*4);assert.equal(createHash('sha256').update(readFileSync('dist/'+path)).digest('hex'),m.sha256);assert.equal(createHash('sha256').update(readFileSync('dist/'+source)).digest('hex'),m.sourceSha256);}
add('audio/bgm/v24/intro.wav');add('audio/bgm/intro-cues.json');add('audio/bgm/lobby-fallback.wav');
for(const path of files){
 const full='dist/'+path;assert.ok(statSync(full).isFile(),path+' missing');const b=readFileSync(full);assert.ok(b.length>0,path+' empty');
 if(path.endsWith('.webp'))assert.ok(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP',path+' invalid WebP');
 if(path.endsWith('.svg'))assert.ok(/<svg[\s>]/.test(b.toString()),path+' invalid SVG');
 if(path.endsWith('.json'))JSON.parse(b.toString());
 if(path.endsWith('.wav'))assert.equal(b.subarray(0,4).toString(),'RIFF',path+' invalid WAV');
 if(path.endsWith('.mp3'))assert.ok(b.subarray(0,3).toString()==='ID3'||b[0]===255&&(b[1]&224)===224,path+' invalid MP3');
}
console.log('Release asset audit: '+files.size+' unique local audio/image/character resources verified in dist; '+Object.values(music).filter(v=>v.source==='recording').length+'/9 original recordings.');

const drumMeta=JSON.parse(readFileSync('assets/audio/result/manifest.json','utf8'));assert.deepEqual(JSON.parse(readFileSync('dist/audio/result/manifest.json','utf8')),drumMeta);assert.equal(createHash('sha256').update(readFileSync('dist/audio/result/result-drum.wav')).digest('hex'),drumMeta.sha256);console.log('Published full selected drum recording hash verified.');

const puzzle=JSON.parse(readFileSync('public/images/puzzle/manifest.json','utf8'));
assert.deepEqual(JSON.parse(readFileSync('dist/images/puzzle/manifest.json','utf8')),puzzle);
for(const image of Object.values(puzzle)){
 const data=readFileSync('dist/images/puzzle/'+image.file);
 assert.equal(createHash('sha256').update(data).digest('hex'),image.sha256,'Published puzzle photo hash: '+image.file);
}
