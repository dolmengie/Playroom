import {test} from 'node:test';
import assert from 'node:assert/strict';
import {smoke} from './quality-production-smoke.mjs';
const page='<html><div id="root"></div><script type="module" src="/assets/app.js"></script><link href="/assets/app.css" rel="stylesheet"></html>';
const replies={'/':['text/html',page],'/assets/app.js':['application/javascript','console.log(1)'],'/assets/app.css':['text/css','body{}']};
function fixture(overrides={}){
  const calls=[];
  const fetcher=async(url,opts)=>{assert.equal(url.origin,'https://playroom.pjb777.workers.dev');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');calls.push(url.pathname);const [type,body,status]=({...replies,...overrides})[url.pathname]??['text/plain','missing',404];return new Response(body,{headers:{'content-type':type},status:status??200});};
  return {fetcher,calls};
}
test('quality.smoke.positive: only homepage and same-origin static assets',async()=>{const {fetcher,calls}=fixture();const r=await smoke(fetcher);assert.equal(r.assets,2);assert.deepEqual(calls,['/','/assets/app.js','/assets/app.css']);});
test('quality.smoke.missing-page: fails closed',async()=>{await assert.rejects(smoke(fixture({'/':['text/html','not ready',503]}).fetcher),/non-success/);});
test('quality.smoke.empty-page: fails closed',async()=>{await assert.rejects(smoke(fixture({'/':['text/html',' ']}).fetcher),/empty/);});
test('quality.smoke.missing-root: fails closed',async()=>{await assert.rejects(smoke(fixture({'/':['text/html','<html></html>']}).fetcher),/mount point/);});
test('quality.smoke.missing-asset: fails closed',async()=>{await assert.rejects(smoke(fixture({'/assets/app.js':['text/plain','404',404]}).fetcher),/non-success/);});
test('quality.smoke.spa-fallback: fails closed',async()=>{await assert.rejects(smoke(fixture({'/assets/app.js':['application/javascript','<!doctype html>']}).fetcher),/SPA fallback/);});
test('quality.smoke.wrong-mime: fails closed',async()=>{await assert.rejects(smoke(fixture({'/assets/app.css':['text/html','<html></html>']}).fetcher),/unexpected MIME/);});
test('quality.smoke.external-only: never requests outside origin',async()=>{const {fetcher,calls}=fixture({'/':['text/html','<html><div id="root"></div><script src="https://elsewhere.invalid/assets/app.js"></script><link href="/assets/app.css"></html>']});await assert.rejects(smoke(fetcher),/noncanonical entry asset path/);assert.deepEqual(calls,['/']);});
test('quality.smoke.traversal: reject before requesting asset',async()=>{const {fetcher,calls}=fixture({'/':['text/html',page.replace('/assets/app.js','/assets/../outside.js')]});await assert.rejects(smoke(fetcher),/noncanonical entry asset path/);assert.deepEqual(calls,['/']);});
test('quality.smoke.commented-page: never treats commented markup as live',async()=>{const {fetcher,calls}=fixture({'/':['text/html','<html><body><h1>Site temporarily unavailable</h1><!-- '+page+' --></body></html>']});await assert.rejects(smoke(fetcher),/mount point/);assert.deepEqual(calls,['/']);});
test('quality.smoke.commented-root: rejects hidden mount even with live assets',async()=>{const {fetcher,calls}=fixture({'/':['text/html',page.replace('<div id="root"></div>','<!-- <div id="root"></div> -->')]});await assert.rejects(smoke(fetcher),/mount point/);assert.deepEqual(calls,['/']);});
test('quality.smoke.commented-assets: rejects hidden assets even with live mount',async()=>{const {fetcher,calls}=fixture({'/':['text/html',page.replace('<script','<!-- <script').replace('</html>',' --> </html>')]});await assert.rejects(smoke(fetcher),/entry assets missing/);assert.deepEqual(calls,['/']);});
test('quality.smoke.unclosed-comment: rejects markup hidden until EOF',async()=>{const {fetcher,calls}=fixture({'/':['text/html','<html><body><!-- '+page]});await assert.rejects(smoke(fetcher),/mount point/);assert.deepEqual(calls,['/']);});
test('quality.smoke.comment-with-live-entries: ignores fake external asset without requesting it',async()=>{const {fetcher,calls}=fixture({'/':['text/html',page.replace('<div id="root">','<!-- <script src="https://elsewhere.invalid/assets/fake.js"></script> --> <div id="root">')]});const r=await smoke(fetcher);assert.equal(r.assets,2);assert.deepEqual(calls,['/','/assets/app.js','/assets/app.css']);});
