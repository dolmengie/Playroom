import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const origin='https://playroom.pjb777.workers.dev';

// A bounded check of canonical Vite entry markup, not an HTML5 parser or browser.
// Tokenize attributes (including quoted > and fake tags), and do not scan raw
// text as markup. Fail closed on ambiguous attributes, inert containers, alternate parser modes, or base URL overrides.
function entryTags(html){
  const tags=[];
  const raw=new Set(['script','style','title','textarea','xmp','iframe','noembed','noframes']);
  const space=/^[\t\n\f\r ]+/;
  let pos=0;
  while((pos=html.indexOf('<',pos))!==-1){
    if(html.startsWith('<!--',pos)){
      const end=html.indexOf('-->',pos+4);
      if(end===-1)break;
      pos=end+3;continue;
    }
    const rest=html.slice(pos);
    const declaration=rest.match(/^<!doctype[\t\n\f\r ]+html[\t\n\f\r ]*>/i);
    if(declaration){pos+=declaration[0].length;continue;}
    const end=rest.match(/^<\/[a-z][a-z0-9:-]*[\t\n\f\r ]*>/i);
    if(end){pos+=end[0].length;continue;}
    const start=rest.match(/^<([a-z][a-z0-9:-]*)(?=[\t\n\f\r />])/i);
    assert.ok(start,'noncanonical HTML markup');
    const name=start[1].toLowerCase();
    assert.ok(!['template','noscript','plaintext','svg','math','base','select','frameset','frame','object','embed'].includes(name),'noncanonical inert markup');
    const attrs=new Map();
    pos+=start[0].length;
    for(;;){
      const sep=html.slice(pos).match(space);
      if(sep)pos+=sep[0].length;
      if(html[pos]==='>'){pos++;break;}
      if(html.startsWith('/>',pos)){
        assert.ok(['meta','link','base','br','hr','img','input','source','area','col','embed','param','track','wbr'].includes(name),'noncanonical self-closing markup');
        pos+=2;break;
      }
      assert.ok(sep,'noncanonical attribute separator');
      const attr=html.slice(pos).match(/^([^\t\n\f\r "'<>/=]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r "'<>=`]+)))?/);
      assert.ok(attr,'noncanonical attribute');
      const key=attr[1].toLowerCase();
      assert.ok(!attrs.has(key),'duplicate attribute: '+key);
      attrs.set(key,attr[2]??attr[3]??attr[4]??'');
      pos+=attr[0].length;
    }
    tags.push({name,attrs});
    if(raw.has(name)){
      const close=new RegExp('</'+name+'[\\t\\n\\f\\r ]*>','ig');close.lastIndex=pos;
      const closing=close.exec(html);
      assert.ok(closing,'noncanonical unclosed raw text: '+name);
      pos=close.lastIndex;
    }
  }
  return tags;
}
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
  const tags=entryTags(await get('/',/text\/html/i));
  assert.ok(tags.some(t=>t.name==='html'),'HTML document missing');
  const roots=tags.filter(t=>t.attrs.get('id')==='root');
  assert.ok(roots.length===1&&roots[0].name==='div','React mount point missing or ambiguous');
  const scripts=tags.filter(t=>t.name==='script'&&t.attrs.has('src'));
  const css=tags.filter(t=>t.name==='link'&&t.attrs.get('href')?.endsWith('.css'));
  assert.ok(scripts.length&&css.length,'Vite JS/CSS entry assets missing');
  const assets=[...new Set([...scripts.map(t=>t.attrs.get('src')),...css.map(t=>t.attrs.get('href'))])];
  assert.ok(assets.length<=20,'too many entry assets for bounded smoke');
  for(const asset of assets)assert.match(asset,/^\/assets\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:js|css)$/,'noncanonical entry asset path');
  assert.ok(scripts.some(t=>t.attrs.get('type')?.toLowerCase()==='module'&&t.attrs.get('src').endsWith('.js')),'Vite module entry missing');
  assert.ok(css.some(t=>t.attrs.get('rel')?.toLowerCase().split(/\s+/).includes('stylesheet')),'Vite stylesheet entry missing');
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

