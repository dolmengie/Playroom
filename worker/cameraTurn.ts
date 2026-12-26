// Only server-side secrets may mint credentials. Return a bounded failure code,
// never the provider's error text, request URL, TURN key or account API token.
export const TURN_TTL_SECONDS=14400;
export const TURN_PROVIDER_TIMEOUT_MS=5000;
type TurnServer={urls:string[];username?:string;credential?:string};
type TurnIssue='issued'|'missing_both'|'missing_key_id'|'missing_key_secret'|'invalid_key_id'|'invalid_key_secret'|'provider_http'|'provider_timeout'|'provider_network'|'invalid_response';
export type TurnMintResult={iceServers:TurnServer[];diagnostic:{code:TurnIssue;httpStatus?:number}};
const failure=(code:TurnIssue,httpStatus?:number):TurnMintResult=>({iceServers:[],diagnostic:{code,...(httpStatus!==undefined?{httpStatus}:{})}});
export async function mintTurnDetailed(key:string|undefined,secret:string|undefined,fetcher:typeof fetch=fetch):Promise<TurnMintResult>{
 key=key?.trim();secret=secret?.trim();
 if(!key&&!secret)return failure('missing_both');
 if(!key)return failure('missing_key_id');
 if(!secret)return failure('missing_key_secret');
 if(!/^[a-zA-Z0-9_-]{1,128}$/.test(key))return failure('invalid_key_id');
 // Cloudflare Workers reject redirect:'error' without a compatibility flag.
 // Manual mode never forwards the bearer secret to a redirect destination.
 if(!/^[A-Za-z0-9_-]{1,512}$/.test(secret))return failure('invalid_key_secret');
 const signal=AbortSignal.timeout(TURN_PROVIDER_TIMEOUT_MS);
 const request=()=>fetcher('https://rtc.live.cloudflare.com/v1/turn/keys/'+key+'/credentials/generate-ice-servers',{
   method:'POST',redirect:'manual',signal,
   headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
   body:JSON.stringify({ttl:TURN_TTL_SECONDS})
  });
 try{
  let response:Response;
  // Retry at most once, under the original shared deadline. Never retry
  // authorization/configuration failures, redirects, rate limits or timeouts.
  for(let attempt=0;;attempt++){
   try{response=await request();}
   catch(e){if(attempt||signal.aborted)throw e;await new Promise(r=>setTimeout(r,150));if(signal.aborted)return failure('provider_timeout');continue;}
   if(!attempt&&[502,503,504].includes(response.status)&&!signal.aborted){
    await response.body?.cancel().catch(()=>{});await new Promise(r=>setTimeout(r,150));
    if(signal.aborted)return failure('provider_timeout');continue;
   }
   break;
  }
  if(!response.ok)return failure('provider_http',response.status);
  let payload:unknown;try{payload=await response.json();}catch{return failure(signal.aborted?'provider_timeout':'invalid_response');}
  if(!payload||typeof payload!=='object'||!Array.isArray((payload as {iceServers?:unknown}).iceServers))return failure('invalid_response');
  const result:TurnServer[]=[];
  for(const raw of (payload as {iceServers:unknown[]}).iceServers.slice(0,8)){
   if(!raw||typeof raw!=='object')continue;
   const item=raw as Record<string,unknown>;const urls=(Array.isArray(item.urls)?item.urls:[item.urls]).filter((u):u is string=>typeof u==='string'&&/^(?:turns?|stun):(?:turn|stun)\.cloudflare\.com(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?$/.test(u)&&!/:53(?:\?|$)/.test(u)).slice(0,8);
   if(!urls.length)continue;
   if(urls.some(u=>u.startsWith('turn'))){if(typeof item.username!=='string'||typeof item.credential!=='string'||!item.username||!item.credential||item.username.length>1024||item.credential.length>1024)continue;result.push({urls,username:item.username,credential:item.credential});}
   else result.push({urls});
  }
  return result.some(s=>s.urls.some(u=>u.startsWith('turn')))?{iceServers:result,diagnostic:{code:'issued'}}:failure('invalid_response');
 }catch{return failure(signal.aborted?'provider_timeout':'provider_network');}
}
// Retain the existing array contract for callers and regression tests.
export async function mintTurn(key:string,secret:string,fetcher:typeof fetch=fetch):Promise<TurnServer[]>{return (await mintTurnDetailed(key,secret,fetcher)).iceServers;}
