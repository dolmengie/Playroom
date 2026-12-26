export const ICE_CONFIG:RTCConfiguration={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],iceCandidatePoolSize:1,iceTransportPolicy:'all'};
export function createTurnResolver(){
 let scope='',expiry=0,request:Promise<RTCConfiguration>|undefined,controller:AbortController|undefined;
 const clear=()=>{controller?.abort();controller=undefined;scope='';expiry=0;request=undefined;};
 const get=(code?:string,token?:string):Promise<RTCConfiguration>=>{
  if(!code||!token)return Promise.resolve(ICE_CONFIG);
  const next=code+'|'+token;if(scope!==next){clear();scope=next;}
  if(request&&Date.now()<expiry)return request;
  controller=new AbortController();const active=controller;expiry=Date.now()+60000;
  const timer=setTimeout(()=>active.abort(),3000);
  request=(async()=>{try{
    const response=await fetch('/api/rooms/'+encodeURIComponent(code)+'/turn',{method:'POST',headers:{authorization:'Bearer '+token},signal:active.signal,cache:'no-store'});
    if(!response.ok)return ICE_CONFIG;
    const data=await response.json() as {iceServers?:RTCIceServer[];ttl?:number};
    if(active.signal.aborted||scope!==next||!Array.isArray(data.iceServers)||!data.iceServers.length)return ICE_CONFIG;
    expiry=Date.now()+Math.max(60000,((data.ttl||0)-120)*1000);
    return {...ICE_CONFIG,iceServers:[...ICE_CONFIG.iceServers!,...data.iceServers]};
   }catch{return ICE_CONFIG;}finally{clearTimeout(timer);}})();
  return request;
 };
 return {get,clear};
}
