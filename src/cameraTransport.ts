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
export const cameraSendProfiles={
 direct:{width:640,height:480,fps:15,bitrate:500000},
 turn:{width:480,height:360,fps:12,bitrate:300000}
} as const;
export type CameraQualityPath=keyof typeof cameraSendProfiles;
export async function configureSender(sender:RTCRtpSender,settings:MediaTrackSettings,path:CameraQualityPath='direct'):Promise<boolean>{
 try{
  const params=sender.getParameters();if(!params.encodings?.length)return false;
  const profile=cameraSendProfiles[path];
  const scale=Math.max(1,(settings.width||640)/profile.width,(settings.height||480)/profile.height);
  for(const encoding of params.encodings){
   encoding.maxBitrate=profile.bitrate;encoding.maxFramerate=profile.fps;
   // Explicitly restore 1 when returning from TURN to a direct path.
   if(scale>1||(encoding.scaleResolutionDownBy??1)>1)encoding.scaleResolutionDownBy=scale;
  }
  await sender.setParameters(params);return true;
 }catch{return false;/* Older browsers retain their native adaptive encoding. */}
}
// One controller per peer generation; never change the capture source or JPEG
// fallback. Keep the last confirmed profile when the browser hides ICE stats.
export function createSenderQualityController(
 pc:Pick<RTCPeerConnection,'connectionState'|'getStats'|'getSenders'>,
 isCurrent:()=>boolean,
 readPath:(report:RTCStatsReport)=>CameraQualityPath|'unknown'
){
 let profile:CameraQualityPath='direct',running=false,queued=false,queuedForce=false;
 const applied=new WeakMap<RTCRtpSender,CameraQualityPath>();
 const refresh=async(force=false):Promise<void>=>{
  if(!isCurrent())return;
  if(running){queued=true;queuedForce||=force;return;}
  running=true;
  try{
   if(pc.connectionState==='connected'){
    try{
     const stats=await pc.getStats();
     if(!isCurrent())return;
     if(pc.connectionState==='connected'){const path=readPath(stats);if(path!=='unknown')profile=path;}
    }catch{/* Unknown path: preserve previous profile. */}
   }
   if(!isCurrent())return;
   for(const sender of pc.getSenders()){
    if(!isCurrent())return;
    if(sender.track?.kind!=='video'||!force&&applied.get(sender)===profile)continue;
    const ok=await configureSender(sender,sender.track.getSettings?.()||{},profile);
    if(!isCurrent())return;
    if(ok)applied.set(sender,profile);
   }
  }finally{
   running=false;
   if(queued&&isCurrent()){const forceNext=queuedForce;queued=false;queuedForce=false;void refresh(forceNext).catch(()=>{});}
  }
 };
 return {refresh};
}
