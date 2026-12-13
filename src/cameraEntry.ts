// A missing/broken camera is not a reason to exclude a team. Permission
// denial is different: never register a team after a rejected permission request.
export async function cameraForEntry(devices: (Pick<MediaDevices,'getUserMedia'>&Partial<Pick<MediaDevices,'enumerateDevices'>>)|undefined,secure=true):Promise<MediaStream|null>{
 if(!secure)throw new Error('보안 연결(HTTPS)에서 카메라를 허용한 뒤 입장해주세요.');
 if(!devices?.getUserMedia)return null;
 try{
  const video:MediaTrackConstraints={facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},aspectRatio:{ideal:4/3},...{resizeMode:{ideal:'none'}}};
  let stream=await devices.getUserMedia({video,audio:false});
  // Browser camera labels are not standardized. Only switch when a front
  // wide-angle camera is explicitly identifiable; never guess a rear camera.
  try{
   const track=stream.getVideoTracks()[0],current=track?.getSettings?.().deviceId;
   const cameras=await devices.enumerateDevices?.()||[];
   const wide=cameras.find(d=>d.kind==='videoinput'&&d.deviceId!==current&&/(front|selfie|user.facing|전면|前置|フロント)/i.test(d.label)&&/(ultra.?wide|wide.?angle|wide|광각|超广角|広角)/i.test(d.label));
   if(wide&&wide.deviceId){const candidate=await devices.getUserMedia({video:{...video,deviceId:{exact:wide.deviceId}},audio:false});if(candidate.getVideoTracks().some(t=>t.readyState==='live'&&t.getSettings?.().facingMode!=='environment')){stream.getTracks().forEach(t=>t.stop());stream=candidate;}else candidate.getTracks().forEach(t=>t.stop());}
  }catch{/* Some phones cannot expose or open another physical lens. Keep the working front camera. */}
  try{const track=stream.getVideoTracks()[0];const caps=track?.getCapabilities?.() as (MediaTrackCapabilities&{zoom?:{min?:number}})|undefined;const min=caps?.zoom?.min;if(typeof min==='number'&&Number.isFinite(min)&&min>0)await track.applyConstraints({...video,advanced:[{zoom:min} as MediaTrackConstraintSet]});}catch{/* Zoom is optional and may be restricted by permission or the driver. */}
  if(!stream.getVideoTracks().some(t=>t.readyState==='live')){stream.getTracks().forEach(t=>t.stop());return null;}
  // Prepare the camera without sending live video before the reveal phase.
  stream.getVideoTracks().forEach(t=>{t.enabled=false;});
  return stream;
 }catch(error){
  const name=(error as {name?:string}|null)?.name;
  if(['NotFoundError','DevicesNotFoundError','NotReadableError','TrackStartError','AbortError','OverconstrainedError','ConstraintNotSatisfiedError','NotSupportedError'].includes(name||''))return null;
  if(['NotAllowedError','PermissionDeniedError','SecurityError','PermissionDismissedError'].includes(name||''))throw new Error('카메라 권한을 허용해야 입장할 수 있습니다. 브라우저의 카메라 권한을 허용하고 다시 입장해주세요.');
  throw new Error('카메라 권한을 확인하지 못했습니다. 브라우저 설정을 확인한 후 다시 입장해주세요.');
 }
}
