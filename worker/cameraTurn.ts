// Only server-side secrets may mint credentials. Return a bounded failure code,
// never the provider's error text, request URL, TURN key or account API token.
export const TURN_TTL_SECONDS=14400;
export const TURN_PROVIDER_TIMEOUT_MS=5000;
type TurnServer={urls:string[];username?:string;credential?:string};
type TurnIssue='issued'|'missing_both'|'missing_key_id'|'missing_key_secret'|'invalid_key_id'|'provider_http'|'provider_timeout'|'provider_network'|'invalid_response';
export type TurnMintResult={iceServers:TurnServer[];diagnostic:{code:TurnIssue;httpStatus?:number}};
const failure=(code:TurnIssue,httpStatus?:number):TurnMintResult=>({iceServers:[],diagnostic:{code,...(httpStatus!==undefined?{httpStatus}:{})}});
export async function mintTurnDetailed(key:string|undefined,secret:string|undefined,fetcher:typeof fetch=fetch):Promise<TurnMintResult>{
 key=key?.trim();secret=secret?.trim();
 if(!key&&!secret)return failure('missing_both');
 if(!key)return failure('missing_key_id');
 if(!secret)return failure('missing_key_secret');
 if(!/^[a-zA-Z0-9_-]{1,128}$/.test(key))return failure('invalid_key_id');
 const signal=AbortSignal.timeout(TURN_PROVIDER_TIMEOUT_MS);
 try{
  const response=await fetcher('https://rtc.live.cloudflare.com/v1/turn/keys/'+key+'/credentials/generate-ice-servers',{
   method:'POST',redirect:'error',signal,
   headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
   body:JSON.stringify({ttl:TURN_TTL_SECONDS})
  });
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
