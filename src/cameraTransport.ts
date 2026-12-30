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
// A shared Wi-Fi uplink and one host decoder per tile constrain big reveals.
const groupProfiles={
 direct:{width:384,height:288,fps:10,bitrate:240000},
 turn:{width:320,height:240,fps:10,bitrate:180000}
} as const;
const groupSize=6;
export function relayProfile(shared:boolean,count:number){
 return count>=groupSize
  ? {interval:shared?800:480,width:240,height:180,quality:.48}
  : {interval:shared?520:340,width:320,height:240,quality:.55};
}
export async function configureSender(sender:RTCRtpSender,settings:MediaTrackSettings,path:CameraQualityPath='direct',group=false):Promise<boolean>{
 try{
  const params=sender.getParameters();if(!params.encodings?.length)return false;
  const profile=(group?groupProfiles:cameraSendProfiles)[path];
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
 readPath:(report:RTCStatsReport)=>CameraQualityPath|'unknown',
 count:()=>number=()=>0
){
 let profile:CameraQualityPath='direct',running=false,queued=false,queuedForce=false;
 const applied=new WeakMap<RTCRtpSender,string>();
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
   const group=count()>=groupSize,key=profile+(group?'-group':'');
   for(const sender of pc.getSenders()){
    if(!isCurrent())return;
    if(sender.track?.kind!=='video'||!force&&applied.get(sender)===key)continue;
    const ok=await configureSender(sender,sender.track.getSettings?.()||{},profile,group);
    if(!isCurrent())return;
    if(ok)applied.set(sender,key);
   }
  }finally{
   running=false;
   if(queued&&isCurrent()){const forceNext=queuedForce;queued=false;queuedForce=false;void refresh(forceNext).catch(()=>{});}
  }
 };
 return {refresh};
}

type DecodeCounter={id:string;timestamp:number;frames:number};
// Require two full polling intervals with unchanged decoded frame count.
// A replacement connection starts fresh but inherits the seat's cooldown.
export function createStallMonitor(){
 const samples=new Map<string,{generation:string;counter:DecodeCounter;since:number;at:number}>();
 const requestedAt=new Map<string,number>();
 function sample(id:string,generation:string,counter:DecodeCounter|null,now:number,eligible:boolean,canRepair:boolean){
  if(!eligible||!counter){samples.delete(id);return false;}
  const old=samples.get(id);
  const continuous=old&&old.generation===generation&&old.counter.id===counter.id
   &&old.counter.frames===counter.frames&&counter.timestamp>old.counter.timestamp
   &&now>old.at&&now-old.at<=3500;
  const since=continuous?old.since:now;
  samples.set(id,{generation,counter,since,at:now});
  if(!canRepair||now-since<4000||now-(requestedAt.get(id)??-Infinity)<30000)return false;
  requestedAt.set(id,now);
  return true;
 }
 function retain(ids:Set<string>){
  for(const id of samples.keys())if(!ids.has(id))samples.delete(id);
  for(const id of requestedAt.keys())if(!ids.has(id))requestedAt.delete(id);
 }
 return {sample,retain,resetSamples:()=>samples.clear()};
}
