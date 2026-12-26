export const ICE_CONFIG:RTCConfiguration={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],iceCandidatePoolSize:1,iceTransportPolicy:'all'};
export const TURN_CLIENT_TIMEOUT_MS=7000;
const turnCodes=['issued','missing_both','missing_key_id','missing_key_secret','invalid_key_id','invalid_key_secret','provider_http','provider_timeout','provider_network','invalid_response','room_http','client_timeout','client_network','client_response','unknown'] as const;
export type TurnDiagnostic={code:typeof turnCodes[number];httpStatus?:number};
export type TurnResolution={config:RTCConfiguration;diagnostic:TurnDiagnostic};
// Accept only the explicit enum and bounded status. Discard any extra fields,
// including credential strings and untrusted text from other clients.
export function normalizeTurnDiagnostic(raw:unknown):TurnDiagnostic{
 if(!raw||typeof raw!=='object')return {code:'unknown'};
 const v=raw as Record<string,unknown>;
 if(!turnCodes.includes(v.code as TurnDiagnostic['code']))return {code:'unknown'};
 const code=v.code as TurnDiagnostic['code'],status=v.httpStatus;
 return (code==='provider_http'||code==='room_http')&&typeof status==='number'&&Number.isInteger(status)&&status>=100&&status<=599?{code,httpStatus:status}:{code};
}
const fallback=(diagnostic:TurnDiagnostic):TurnResolution=>({config:ICE_CONFIG,diagnostic});
export function createTurnResolver(){
 let scope='',expiry=0,request:Promise<TurnResolution>|undefined,controller:AbortController|undefined;
 const clear=()=>{controller?.abort();controller=undefined;scope='';expiry=0;request=undefined;};
 const getWithDiagnostic=(code?:string,token?:string):Promise<TurnResolution>=>{
  if(!code||!token)return Promise.resolve(fallback({code:'unknown'}));
  const next=code+'|'+token;if(scope!==next){clear();scope=next;}
  if(request&&Date.now()<expiry)return request;
  controller=new AbortController();const active=controller;expiry=Date.now()+60000;
  let timedOut=false;const timer=setTimeout(()=>{timedOut=true;active.abort();},TURN_CLIENT_TIMEOUT_MS);
  const cancelled=()=>active.signal.aborted||scope!==next;
  request=(async()=>{try{
    const response=await fetch('/api/rooms/'+encodeURIComponent(code)+'/turn',{method:'POST',headers:{authorization:'Bearer '+token},signal:active.signal,cache:'no-store'});
    if(cancelled())return fallback({code:timedOut?'client_timeout':'unknown'});
    if(!response.ok)return fallback({code:'room_http',httpStatus:response.status});
    let raw:unknown;try{raw=await response.json();}catch{return fallback({code:timedOut?'client_timeout':'client_response'});}
    if(cancelled())return fallback({code:timedOut?'client_timeout':'unknown'});
    if(!raw||typeof raw!=='object')return fallback({code:'client_response'});
    const data=raw as {iceServers?:RTCIceServer[];ttl?:number;diagnostic?:unknown};
    const diagnostic=normalizeTurnDiagnostic(data.diagnostic);
    const hasRelay=Array.isArray(data.iceServers)&&data.iceServers.some(s=>s&&typeof s==='object'&&(Array.isArray(s.urls)?s.urls:[s.urls]).some(u=>typeof u==='string'&&/^turns?:/.test(u)));
    if(!hasRelay)return fallback(diagnostic.code==='issued'?{code:'client_response'}:diagnostic);
    expiry=Date.now()+Math.max(60000,((data.ttl||0)-120)*1000);
    return {config:{...ICE_CONFIG,iceServers:[...ICE_CONFIG.iceServers!,...data.iceServers!]},diagnostic:{code:'issued'}};
   }catch{return fallback({code:timedOut?'client_timeout':cancelled()?'unknown':'client_network'});}finally{clearTimeout(timer);}})();
  return request;
 };
 const get=async(code?:string,token?:string):Promise<RTCConfiguration>=>(await getWithDiagnostic(code,token)).config;
 return {get,getWithDiagnostic,clear};
}
