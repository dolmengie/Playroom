import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {transformWithOxc} from 'vite';
import {pathToFileURL} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const source=process.env.PUZZLE_SCENE_SOURCE||'src/GameScenes.tsx';
// Fail on the previous reveal implementation where separate cropped SVGs
// and labels were each laid out independently instead of one continuous image.
assert.match(readFileSync(source,'utf8'),/<PicturePuzzle\s+pieces=\{nums\}/,'GameScene must render a shared source photo, not independently laid-out SVG illustrations');
const toModule=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const jsx=await transformWithOxc(readFileSync(process.env.PUZZLE_COMPONENT_SOURCE||'src/PicturePuzzle.tsx','utf8'),'src/PicturePuzzle.tsx',{jsx:{runtime:'automatic'}});
const runtime=pathToFileURL(createRequire(import.meta.url).resolve('react/jsx-runtime')).href;
const {PicturePuzzle}=await import(toModule(jsx.code.replaceAll('"react/jsx-runtime"',JSON.stringify(runtime)).replaceAll('"react"',JSON.stringify(pathToFileURL(createRequire(import.meta.url).resolve('react')).href))));
const {getDesignedRound}=await import(toModule(stripTypeScriptTypes(readFileSync('src/roundDesign.ts','utf8'))));
const manifest=JSON.parse(readFileSync('public/images/puzzle/manifest.json','utf8'));
assert.deepEqual(Object.keys(manifest).sort(),['canal','red-panda','snowglobe','tiger']);
for(const a of Object.values(manifest)){
 assert.equal(a.license,'CC0-1.0');assert.match(a.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
 const bytes=readFileSync('public/images/puzzle/'+a.file);assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);
 assert.equal(a.width,600);assert.equal(a.height,600);
}
let rounds=0;
const render=props=>renderToStaticMarkup(React.createElement(PicturePuzzle,props));
for(const seed of [undefined,...Array.from({length:50},(_,i)=>i)])for(let round=0;round<3;round++){
 const d=getDesignedRound('picture-puzzle',round,seed),pieces=d.numbers,n=pieces.length,h=600/n;
 const source='/images/puzzle/'+['red-panda','tiger','canal'][round]+'.webp';
 const question=render({pieces,round,'data-reveal':false}),reveal=render({pieces,round,'data-reveal':true});
 assert.equal([...question.matchAll(/<svg /g)].length,n);
 assert.equal([...question.matchAll(/<image href="([^"]+)"/g)].map(m=>m[1]).every(x=>x===source),true);
 assert.deepEqual([...question.matchAll(/viewBox="0 (\d+) 600 (\d+)"/g)].map(m=>[+m[1],+m[2]]),pieces.map(p=>[p*h,h]));
 assert.deepEqual([...question.matchAll(/<rect x="0" y="(\d+)" width="600" height="(\d+)"/g)].map(m=>[+m[1],+m[2]]),pieces.map(p=>[p*h,h]));
 const clipIds=[...question.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(clipIds).size,n);
 assert.deepEqual([...question.matchAll(/clip-path="url\(#([^"]+)\)"/g)].map(m=>m[1]),clipIds);
 assert.deepEqual([...question.matchAll(/<b>(\d+)번<\/b>/g)].map(m=>+m[1]),Array.from({length:n},(_,i)=>i+1));
 assert.doesNotMatch(question,/<img |picture-puzzle-order/);
 assert.equal([...reveal.matchAll(/<img /g)].length,1);
 assert.match(reveal,/<div class="picture-puzzle-photo-frame"><img [^>]+\/><\/div><figcaption /);
 assert.doesNotMatch(reveal,/<svg |<image /);
 assert.ok(reveal.includes('src="'+source+'"'));
 const labels=Array.from({length:n},(_,i)=>pieces.indexOf(i)+1);
 assert.equal(labels.join('-'),d.solution);
 assert.ok(reveal.includes('>'+labels.join(' → ')+'</figcaption>'));
 assert.ok(reveal.includes('위에서 아래로 복원한 조각 번호: '+labels.join('번, ')+'번'));
 rounds++;
}
const sample={pieces:[1,0,3,2],round:0,example:true};
assert.match(render({...sample,'data-reveal':false}),/snowglobe\.webp/);
assert.match(render({...sample,'data-reveal':true}),/>2 → 1 → 4 → 3<\/figcaption>/);
assert.equal(render({pieces:[0,0,1,2],round:0,'data-reveal':false}),'');
console.log('Picture puzzle photo integrity: '+rounds+' seeded round layouts, exact crop coordinates, original-image reveal, answer mapping, separate example, malformed permutation rejection and four CC0 asset hashes passed.');
