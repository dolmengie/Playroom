// Only server-side secrets may mint credentials. The browser receives short-lived
// ICE credentials, never the Cloudflare TURN key or its API token.
export const TURN_TTL_SECONDS=14400;
type TurnServer={urls:string[];username?:string;credential?:string};
export async function mintTurn(key:string,secret:string,fetcher:typeof fetch=fetch):Promise<TurnServer[]>{
 if(!/^[a-zA-Z0-9_-]{1,128}$/.test(key)||!secret)return [];
 const response=await fetcher('https://rtc.live.cloudflare.com/v1/turn/keys/'+key+'/credentials/generate-ice-servers',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(2500),
  headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
  body:JSON.stringify({ttl:TURN_TTL_SECONDS})
 });
 if(!response.ok)return [];
 const payload=await response.json() as {iceServers?:unknown};
 if(!Array.isArray(payload.iceServers))return [];
 const result:TurnServer[]=[];
 for(const raw of payload.iceServers.slice(0,8)){
  if(!raw||typeof raw!=='object')continue;
  const item=raw as Record<string,unknown>;const urls=(Array.isArray(item.urls)?item.urls:[item.urls]).filter((u):u is string=>typeof u==='string'&&/^(?:turns?|stun):(?:turn|stun)\.cloudflare\.com(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?$/.test(u)&&!/:53(?:\?|$)/.test(u)).slice(0,8);
  if(!urls.length)continue;
  if(urls.some(u=>u.startsWith('turn'))){if(typeof item.username!=='string'||typeof item.credential!=='string'||!item.username||!item.credential||item.username.length>1024||item.credential.length>1024)continue;result.push({urls,username:item.username,credential:item.credential});}
  else result.push({urls});
 }
 return result.some(s=>s.urls.some(u=>u.startsWith('turn')))?result:[];
}
