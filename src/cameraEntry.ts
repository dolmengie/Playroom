// A missing/broken camera is not a reason to exclude a team. Permission
// denial is different: never register a team after a rejected permission request.
export async function cameraForEntry(devices: Pick<MediaDevices,'getUserMedia'>|undefined,secure=true):Promise<MediaStream|null>{
 if(!secure)throw new Error('보안 연결(HTTPS)에서 카메라를 허용한 뒤 입장해주세요.');
 if(!devices?.getUserMedia)return null;
 try{
  const stream=await devices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}},audio:false});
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
