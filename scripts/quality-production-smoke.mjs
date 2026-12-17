import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const origin='https://playroom.pjb777.workers.dev';
export async function smoke(fetcher=fetch){
  const get=async(path,type)=>{
    const url=new URL(path,origin);
    assert.equal(url.origin,origin,'external asset not permitted');
    const r=await fetcher(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000)});
    assert.ok(r.ok,'non-success response for '+url.pathname);
    const mime=r.headers.get('content-type')||'';
    assert.match(mime,type,'unexpected MIME for '+url.pathname);
    const body=await r.text();
    assert.ok(body.trim().length>0,'empty response for '+url.pathname);
    return body;
  };
  // Ignore commented-out markup; the smoke only checks canonical Vite HTML, not a general HTML parser.
  const html=(await get('/',/text\/html/i)).replace(/<!--[\s\S]*?(?:-->|$)/g,' ');
  assert.match(html,/<html\b/i);
  assert.match(html,/id=["']root["']/i,'React mount point missing');
  const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1]);
  const css=[...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)["']/gi)].map(m=>m[1]);
  assert.ok(scripts.length&&css.length,'Vite JS/CSS entry assets missing');
  const assets=[...new Set([...scripts,...css])];
  assert.ok(assets.length<=20,'too many entry assets for bounded smoke');
  for(const asset of assets)assert.match(asset,/^\/assets\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:js|css)$/,'noncanonical entry asset path');
  for(const asset of assets){
    const body=await get(asset,asset.endsWith('.js')?/(javascript|ecmascript)/i:/text\/css/i);
    assert.doesNotMatch(body.trimStart().slice(0,80),/^(<!doctype|<html)/i,'SPA fallback returned instead of asset');
  }
  return {root:true,assets:assets.length,scope:'read-only homepage + static entry assets; does not prove deployed commit SHA, game behavior or real-device operation'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const report=resolve(process.env.QUALITY_REPORT||'quality-results/production-smoke.json');
  let result;
  try{result={status:'passed',...await smoke()};console.log('Production smoke passed:',result.assets,'assets');}
  catch(e){result={status:'failed',error:e.message};console.error('Production smoke failed:',e.message);process.exitCode=1;}
  mkdirSync(dirname(report),{recursive:true});writeFileSync(report,JSON.stringify(result,null,2)+'\n');
}
