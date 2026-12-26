import type {TurnDiagnostic} from './turnConfig';
// Host-only, in-memory observations. Never retain candidate addresses, SDP or credentials.
export type CandidateKind='host'|'srflx'|'prflx'|'relay';
type Stat={id:string;type:string;[key:string]:unknown};
export type VideoCounter={id:string;timestamp:number;frames:number;bytes:number|null};
export type CameraMetrics={local:CandidateKind[];remote:CandidateKind[];path:'direct'|'turn'|'unknown';protocol:'udp'|'tcp'|'tls'|'unknown';rttMs:number|null;fps:number|null;kbps:number|null;width:number|null;height:number|null;counter:VideoCounter|null};
export type CameraDiagnosis=Omit<CameraMetrics,'counter'>&{connection:string;ice:string;gathering:string;turn:boolean|null;hostTurn?:TurnDiagnostic;playerTurn?:TurnDiagnostic;errors:number[];reason:string;display:'webrtc'|'jpeg'|'waiting'|'idle';at:number};
export const emptyMetrics=():CameraMetrics=>({local:[],remote:[],path:'unknown',protocol:'unknown',rttMs:null,fps:null,kbps:null,width:null,height:null,counter:null});
const kinds:CandidateKind[]=['host','srflx','prflx','relay'];
const kind=(v:unknown):v is CandidateKind=>kinds.includes(v as CandidateKind);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function summarizeCameraStats(report:Iterable<unknown>,previous:VideoCounter|null=null):CameraMetrics{
 const entries=[...report].filter((v):v is Stat=>!!v&&typeof v==='object'&&typeof (v as Stat).id==='string'&&typeof (v as Stat).type==='string');
 const byId=new Map(entries.map(s=>[s.id,s])),out=emptyMetrics();
 for(const s of entries){if(kind(s.candidateType)){const target=s.type==='local-candidate'?out.local:s.type==='remote-candidate'?out.remote:null;if(target&&!target.includes(s.candidateType))target.push(s.candidateType);}}
 out.local.sort();out.remote.sort();
 const ids=[...new Set(entries.filter(s=>s.type==='transport'&&typeof s.selectedCandidatePairId==='string').map(s=>s.selectedCandidatePairId as string))];
 const nominated=entries.filter(s=>s.type==='candidate-pair'&&s.nominated===true&&s.state==='succeeded');
 const pair=ids.length===1?byId.get(ids[0]):ids.length===0&&nominated.length===1?nominated[0]:undefined;
 if(pair?.type==='candidate-pair'){
  const l=byId.get(String(pair.localCandidateId)),r=byId.get(String(pair.remoteCandidateId));
  if(l?.candidateType==='relay'||r?.candidateType==='relay')out.path='turn';
  else if(kind(l?.candidateType)&&kind(r?.candidateType))out.path='direct';
  const proto=l?.candidateType==='relay'?l.relayProtocol??l.protocol:r?.candidateType==='relay'?r.relayProtocol??r.protocol:l?.protocol??r?.protocol;
  if(proto==='udp'||proto==='tcp'||proto==='tls')out.protocol=proto;
  if(finite(pair.currentRoundTripTime))out.rttMs=Math.round(pair.currentRoundTripTime*1000);
 }
 const video=entries.filter(s=>s.type==='inbound-rtp'&&(s.kind==='video'||s.mediaType==='video')).sort((a,b)=>(Number(b.framesDecoded)||0)-(Number(a.framesDecoded)||0))[0];
 if(video){
  if(finite(video.timestamp)&&finite(video.framesDecoded))out.counter={id:video.id,timestamp:video.timestamp,frames:video.framesDecoded,bytes:finite(video.bytesReceived)?video.bytesReceived:null};
  if(finite(video.frameWidth)&&finite(video.frameHeight)&&video.frameWidth>0&&video.frameHeight>0){out.width=video.frameWidth;out.height=video.frameHeight;}
  if(out.counter&&previous&&previous.id===out.counter.id&&out.counter.bytes!==null&&previous.bytes!==null&&out.counter.timestamp>previous.timestamp&&out.counter.bytes>=previous.bytes)out.kbps=Math.round((out.counter.bytes-previous.bytes)*8/(out.counter.timestamp-previous.timestamp));
  if(finite(video.framesPerSecond))out.fps=Math.round(video.framesPerSecond*10)/10;
  else if(out.counter&&previous&&previous.id===out.counter.id&&out.counter.timestamp>previous.timestamp&&out.counter.frames>=previous.frames)out.fps=Math.round((out.counter.frames-previous.frames)*10000/(out.counter.timestamp-previous.timestamp))/10;
 }
 return out;
}
export function describeCamera(input:{connection:string;ice:string;gathering:string;turn:boolean|null;hostTurn?:TurnDiagnostic;playerTurn?:TurnDiagnostic;errors:number[];metrics:CameraMetrics;reveal:boolean;visible:boolean;jpeg:boolean;unavailable:boolean;ageMs:number;statsAvailable:boolean;at:number}):CameraDiagnosis{
 const {connection,ice,gathering,turn,metrics,reveal,visible,jpeg,unavailable,ageMs,statsAvailable,at}=input;
 const display=!reveal?'idle':visible?'webrtc':jpeg?'jpeg':'waiting';
 let reason='연결 확인 중';
 if(unavailable)reason='참가 기기에서 카메라 사용 불가 알림';
 else if(connection==='none')reason='참가 기기의 WebRTC 연결 요청 대기';
 else if(ice==='failed')reason=turn===false?'ICE 경로 연결 실패 · TURN 사용 불가':'ICE 경로 연결 실패';
 else if(connection==='failed')reason='WebRTC 연결 실패 · 원인 추가 확인 필요';
 else if(ice==='disconnected'||connection==='disconnected')reason='네트워크 경로 연결 끊김';
 else if(connection==='connected'){
  if(!reveal)reason='연결 정상 · 영상 공개 대기';
  else if(visible)reason='실시간 영상 수신 정상';
  else if(!statsAvailable)reason='영상 미표시 · 브라우저 통계 확인 불가';
  else if(metrics.fps!==null&&metrics.fps>0)reason='영상 디코딩 중 · 화면 재생 확인 필요';
  else if(metrics.fps===0)reason='WebRTC 연결됨 · 수신 영상 프레임 없음';
  else reason='WebRTC 연결됨 · 영상 수신 확인 중';
 }else if(ageMs>=10000)reason='WebRTC 연결 시간 초과 · 재연결 시도 중';
 else if(gathering==='gathering')reason='ICE 연결 후보 수집 중';
 const {counter:_,...safe}=metrics;
 return {...safe,fps:reveal?safe.fps:null,kbps:reveal?safe.kbps:null,width:reveal?safe.width:null,height:reveal?safe.height:null,connection,ice,gathering,turn,hostTurn:input.hostTurn,playerTurn:input.playerTurn,errors:[...new Set(input.errors.filter(n=>Number.isInteger(n)&&n>=300&&n<=799))].slice(0,8),reason,display,at};
}
