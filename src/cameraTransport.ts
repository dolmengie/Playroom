// Bound candidate storage by participant and generation; ignore expired candidates.
export const INITIAL_CONNECT_MS=10000;
export const DISCONNECT_GRACE_MS=4000;
export const retryDelay=(attempt:number)=>1000*Math.pow(2,Math.min(3,Math.max(0,attempt)));
export const camConstraints={width:{ideal:640,max:640},height:{ideal:480,max:480},frameRate:{ideal:15,max:15}} as const;
type Batch={at:number;items:RTCIceCandidateInit[]};
export class EarlyCandidates{
 private peers=new Map<string,Map<string,Batch>>();
 add(id:string,gen:string,candidate:RTCIceCandidateInit,now=Date.now()){
  if(!gen||gen.length>64)return;
  let batches=this.peers.get(id);if(!batches){if(this.peers.size>=12)return;batches=new Map();this.peers.set(id,batches);}
  for(const [key,batch] of batches)if(now-batch.at>15000)batches.delete(key);
  let batch=batches.get(gen);if(!batch){if(batches.size>=2)batches.delete(batches.keys().next().value!);batch={at:now,items:[]};batches.set(gen,batch);}
  if(batch.items.length<64)batch.items.push(candidate);
 }
 take(id:string,gen:string,now=Date.now()){
  const batches=this.peers.get(id),batch=batches?.get(gen);batches?.delete(gen);if(batches&&!batches.size)this.peers.delete(id);
  return batch&&now-batch.at<=15000?batch.items:[];
 }
 retain(ids:Set<string>){for(const id of this.peers.keys())if(!ids.has(id))this.peers.delete(id);}
 clear(){this.peers.clear();}
}
export async function configureSender(sender:RTCRtpSender,settings:MediaTrackSettings){
 try{
  const params=sender.getParameters();if(!params.encodings?.length)return;
  const scale=Math.max(1,(settings.width||0)/640,(settings.height||0)/480);
  for(const encoding of params.encodings){encoding.maxBitrate=500000;encoding.maxFramerate=15;if(scale>1)encoding.scaleResolutionDownBy=scale;}
  await sender.setParameters(params);
 }catch{/* Older browsers retain their native adaptive encoding. */}
}
