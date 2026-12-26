// Permission denial is not the same as an absent/broken camera. Never
// register a new participant after a rejected permission request.
export type CameraEntryIssue='permission'|'timeout'|'cancelled'|'secure'|'unknown';
export class CameraEntryError extends Error{
 readonly issue:CameraEntryIssue;
 constructor(issue:CameraEntryIssue,message:string){super(message);this.name='CameraEntryError';this.issue=issue;}
}
type EntryOptions={signal?:AbortSignal;timeoutMs?:number;optionalTimeoutMs?:number;allowAlternateLens?:boolean};
const cancelled=()=>new CameraEntryError('cancelled','카메라 확인을 취소했습니다.');
const stop=(stream:MediaStream)=>stream.getTracks().forEach(t=>t.stop());
const checkAbort=(signal:AbortSignal)=>{if(signal.aborted)throw cancelled();};
// getUserMedia itself is not cancellable. Release the UI immediately and
// dispose of a stream if a timed-out/cancelled native request resolves later.
function bounded<T>(request:Promise<T>,signal:AbortSignal,ms:number,timeout:()=>Error,discard?:(value:T)=>void):Promise<T>{
 return new Promise((resolve,reject)=>{
  let settled=false,timer:ReturnType<typeof setTimeout>|undefined;
  const clear=()=>{if(timer!==undefined)clearTimeout(timer);signal.removeEventListener('abort',abort);};
  const fail=(e:unknown)=>{if(settled)return;settled=true;clear();reject(e);};
  const abort=()=>fail(cancelled());
  if(signal.aborted)abort();else{signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>fail(timeout()),ms);}
  request.then(value=>{if(settled){try{discard?.(value);}catch{}return;}settled=true;clear();resolve(value);},fail);
 });
}
export async function cameraForEntry(devices: (Pick<MediaDevices,'getUserMedia'>&Partial<Pick<MediaDevices,'enumerateDevices'>>)|undefined,secure=true,options:EntryOptions={}):Promise<MediaStream|null>{
 if(!secure)throw new CameraEntryError('secure','보안 연결(HTTPS)에서 카메라를 허용한 뒤 입장해주세요.');
 const signal=options.signal??new AbortController().signal,optionalMs=options.optionalTimeoutMs??1800;
 checkAbort(signal);
 if(!devices?.getUserMedia)return null;
 let stream:MediaStream|null=null;
 try{
  const video:MediaTrackConstraints={facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:15},aspectRatio:{ideal:4/3},...{resizeMode:{ideal:'none'}}};
  stream=await bounded(devices.getUserMedia({video,audio:false}),signal,options.timeoutMs??25000,()=>new CameraEntryError('timeout','카메라 권한 확인 시간이 초과되었습니다.'),stop);
  checkAbort(signal);
  stream.getVideoTracks().forEach(t=>{t.enabled=false;});
  // Keep the working front camera if lens discovery or zoom is unavailable,
  // denied or slow. Do not leave an optional second request or track running.
  try{
   const track=stream.getVideoTracks()[0],current=track?.getSettings?.().deviceId;
   const cameras=options.allowAlternateLens===false?[]:await bounded(devices.enumerateDevices?.()??Promise.resolve([]),signal,optionalMs,()=>Error('camera discovery timeout'));
   const wide=cameras.find(d=>d.kind==='videoinput'&&d.deviceId!==current&&/(front|selfie|user.facing|전면|前置|フロント)/i.test(d.label)&&/(ultra.?wide|wide.?angle|wide|광각|超广角|広角)/i.test(d.label));
   if(wide&&wide.deviceId){
    const candidate=await bounded(devices.getUserMedia({video:{...video,deviceId:{exact:wide.deviceId}},audio:false}),signal,optionalMs,()=>Error('alternate camera timeout'),stop);
    candidate.getVideoTracks().forEach(t=>{t.enabled=false;});
    if(candidate.getVideoTracks().some(t=>t.readyState==='live'&&t.getSettings?.().facingMode!=='environment')){stop(stream);stream=candidate;}else stop(candidate);
   }
  }catch{/* Keep the working camera. */}
  checkAbort(signal);
  try{const track=stream.getVideoTracks()[0];const caps=track?.getCapabilities?.() as (MediaTrackCapabilities&{zoom?:{min?:number}})|undefined;const min=caps?.zoom?.min;if(typeof min==='number'&&Number.isFinite(min)&&min>0)await bounded(track.applyConstraints({...video,advanced:[{zoom:min} as MediaTrackConstraintSet]}),signal,optionalMs,()=>Error('zoom timeout'));}catch{/* Zoom is optional. */}
  checkAbort(signal);
  // Apply limits only after opening a camera successfully. An unsupported limit
  // must not be misclassified as a missing camera or denied permission.
  try{const track=stream.getVideoTracks()[0];if(track?.applyConstraints)await bounded(track.applyConstraints({...track.getConstraints?.(),width:{ideal:640,max:640},height:{ideal:480,max:480},frameRate:{ideal:15,max:15},...{resizeMode:{ideal:'crop-and-scale'}}}),signal,optionalMs,()=>Error('camera limit timeout'));}catch{/* Sender limits also protect unsupported capture settings. */}
  checkAbort(signal);
  if(!stream.getVideoTracks().some(t=>t.readyState==='live')){stop(stream);return null;}
  // Prepare the camera without transmitting video before the result reveal.
  stream.getVideoTracks().forEach(t=>{t.enabled=false;});
  return stream;
 }catch(error){
  if(stream)stop(stream);
  if(error instanceof CameraEntryError)throw error;
  const name=(error as {name?:string}|null)?.name;
  if(['NotFoundError','DevicesNotFoundError','NotReadableError','TrackStartError','AbortError','OverconstrainedError','ConstraintNotSatisfiedError','NotSupportedError'].includes(name||''))return null;
  if(['NotAllowedError','PermissionDeniedError','SecurityError','PermissionDismissedError'].includes(name||''))throw new CameraEntryError('permission','카메라 권한을 허용해야 입장할 수 있습니다.');
  throw new CameraEntryError('unknown','카메라 권한을 확인하지 못했습니다. 브라우저 설정을 확인한 후 다시 입장해주세요.');
 }
}
