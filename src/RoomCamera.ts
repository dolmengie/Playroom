import {useEffect,useRef,useState} from 'react';
export type CameraStatus='connecting'|'live'|'retrying'|'unavailable'|'relay';
export const ICE_CONFIG:RTCConfiguration={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],iceCandidatePoolSize:1};
const CAMERA_MAX_BITRATE=1_200_000;
const CAMERA_MAX_FPS=24;
const applySenderLimits=async(sender:RTCRtpSender)=>{try{const params=sender.getParameters();if(!params.encodings?.length)params.encodings=[{}];params.encodings=params.encodings.map(encoding=>({...encoding,maxBitrate:CAMERA_MAX_BITRATE,maxFramerate:CAMERA_MAX_FPS}));await sender.setParameters(params);}catch{/* Sender limits are best-effort on browsers with partial WebRTC support. */}};
export type CameraSignal={type?:string;generation?:string;sdp?:string;candidate?:RTCIceCandidateInit};
type Peer={pc:RTCPeerConnection;generation:string;pending:RTCIceCandidateInit[];startedAt:number};
type Options={shared?:boolean;role?:'host'|'player';code?:string;connected:boolean;hostConnected:boolean;reveal:boolean;stream:MediaStream|null;participantIds:string[];send:(signal:CameraSignal,targetId?:string)=>void;sendFrame:(frame:string)=>void};
export function useRoomCamera(options:Options){
 const latest=useRef(options);latest.current=options;
 const host=useRef<Record<string,Peer>>({}),player=useRef<Peer|null>(null),serial=useRef<Promise<void>>(Promise.resolve()),generation=useRef(0);
 const [streams,setStreams]=useState<Record<string,MediaStream>>({}),[states,setStates]=useState<Record<string,CameraStatus>>({}),[frames,setFrames]=useState<Record<string,{url:string;at:number}>>({}),[playerStatus,setPlayerStatus]=useState<CameraStatus>('unavailable');
 const [retry,setRetry]=useState(0);const [hostVideo,setHostVideo]=useState(false);
 const transmit=(s:CameraSignal,id?:string)=>latest.current.send(s,id);
 const close=(p?:Peer|null)=>{if(p){p.pc.onconnectionstatechange=null;p.pc.onicecandidate=null;p.pc.ontrack=null;p.pc.close();}};
 const onSignal=(signal:CameraSignal,from?:string)=>{
  const scope=latest.current.code;
  serial.current=serial.current.then(async()=>{
   const o=latest.current;if(!o.connected||o.code!==scope||!signal)return;
   if(o.role==='player'){
    if(signal.type==='request-offer'){const p=player.current;if(p&&['new','connecting'].includes(p.pc.connectionState)&&Date.now()-p.startedAt<3500)return;setRetry(v=>v+1);return;}if(signal.type==='video-visible'){setHostVideo(true);return;}if(signal.type==='video-hidden'){setHostVideo(false);return;}
    const p=player.current;if(!p||(signal.generation&&signal.generation!==p.generation))return;
    if(signal.type==='answer'&&p.pc.signalingState==='have-local-offer'){await p.pc.setRemoteDescription({type:'answer',sdp:signal.sdp});for(const c of p.pending.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});}
    else if(signal.candidate){if(p.pc.remoteDescription)await p.pc.addIceCandidate(signal.candidate).catch(()=>{});else if(p.pending.length<64)p.pending.push(signal.candidate);}
    return;
   }
   if(o.role!=='host'||!from||!o.participantIds.includes(from))return;
   if(signal.type==='camera-unavailable'){setStates(s=>({...s,[from]:'unavailable'}));return;}
   if(signal.type==='offer'){
    if(host.current[from]?.generation===signal.generation&&signal.generation)return;close(host.current[from]);const pc=new RTCPeerConnection(ICE_CONFIG),p:Peer={pc,generation:signal.generation||'',pending:[],startedAt:Date.now()};host.current[from]=p;
    setStates(s=>({...s,[from]:'connecting'}));
    pc.onicecandidate=e=>{if(e.candidate&&p.generation)transmit({type:'candidate',generation:p.generation,candidate:e.candidate.toJSON()},from);};
    pc.ontrack=e=>{if(host.current[from]!==p)return;const stream=e.streams[0]||new MediaStream([e.track]);setStreams(s=>({...s,[from]:stream}));};
    pc.onconnectionstatechange=()=>{if(host.current[from]!==p)return;const state=pc.connectionState;setStates(s=>({...s,[from]:state==='connected'?'live':state==='failed'||state==='disconnected'?'retrying':'connecting'}));if(state==='failed')transmit({type:'request-offer'},from);};
    await pc.setRemoteDescription({type:'offer',sdp:signal.sdp});if(host.current[from]!==p||latest.current.code!==scope||!latest.current.connected)return;for(const candidate of p.pending.splice(0))await pc.addIceCandidate(candidate).catch(()=>{});await pc.setLocalDescription(await pc.createAnswer());
    if(host.current[from]===p&&latest.current.code===scope&&latest.current.connected)transmit({type:'answer',sdp:pc.localDescription?.sdp,generation:p.generation},from);
   }else if(signal.candidate){const p=host.current[from];if(!p||signal.generation&&signal.generation!==p.generation)return;if(p.pc.remoteDescription)await p.pc.addIceCandidate(signal.candidate).catch(()=>{});else if(p.pending.length<64)p.pending.push(signal.candidate);}
  }).catch(()=>{if(from)setStates(s=>({...s,[from]:'retrying'}));else setPlayerStatus('retrying');});
 };
 const onFrame=(from:string,url:string)=>{if((latest.current.role!=='host'&&!latest.current.shared)||!latest.current.reveal||!latest.current.participantIds.includes(from)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url)||url.length>85000)return;setFrames(s=>({...s,[from]:{url,at:Date.now()}}));};
 useEffect(()=>{if(options.role!=='host'&&!options.shared)return;return()=>{Object.values(host.current).forEach(close);host.current={};setStreams({});setStates({});setFrames({});};},[options.role,options.shared,options.code,options.connected]);
 const ids=options.participantIds.join('|');
 useEffect(()=>{if(options.role!=='host'&&!options.shared)return;const keep=new Set(latest.current.participantIds);for(const id of Object.keys(host.current)){if(!keep.has(id)){close(host.current[id]);delete host.current[id];}}setStreams(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});setStates(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});setFrames(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});},[options.role,options.shared,ids]);
 useEffect(()=>{if(options.role!=='host'||!options.connected)return;const ask=()=>{for(const id of latest.current.participantIds){const p=host.current[id];if(!p||['failed','closed','disconnected'].includes(p.pc.connectionState))transmit({type:'request-offer'},id);}};ask();const timer=setInterval(ask,2500);return()=>clearInterval(timer);},[options.role,options.code,options.connected,ids]);
 useEffect(()=>{if((options.role!=='host'&&!options.shared)||options.reveal)return;setFrames({});},[options.role,options.shared,options.reveal]);
 useEffect(()=>{if((options.role!=='host'&&!options.shared)||!options.reveal)return;const timer=setInterval(()=>setFrames(s=>{const next=Object.fromEntries(Object.entries(s).filter(([,v])=>Date.now()-v.at<3500));return Object.keys(next).length===Object.keys(s).length?s:next;}),1500);return()=>clearInterval(timer);},[options.role,options.shared,options.reveal]);
 useEffect(()=>{
  if(options.role!=='player'||!options.connected||!options.hostConnected)return;
  if(!options.stream||!options.stream.getVideoTracks().some(t=>t.readyState==='live')){setPlayerStatus('unavailable');transmit({type:'camera-unavailable'});return;}
  let cancelled=false,connectionTimer:ReturnType<typeof setTimeout>|undefined,retryTimer:ReturnType<typeof setTimeout>|undefined,p:Peer|null=null;
  const reconnect=(delay=1500)=>{if(cancelled||retryTimer)return;retryTimer=setTimeout(()=>{retryTimer=undefined;if(!cancelled)setRetry(v=>v+1);},delay);};
  const start=async()=>{try{const pc=new RTCPeerConnection(ICE_CONFIG);p={pc,generation:Date.now()+'-'+(++generation.current),pending:[],startedAt:Date.now()};player.current=p;setPlayerStatus('connecting');
   const current=p;const early:RTCIceCandidateInit[]=[];let offered=false;
   pc.onicecandidate=e=>{if(!e.candidate||cancelled)return;const candidate=e.candidate.toJSON();if(offered)transmit({type:'candidate',generation:current.generation,candidate});else early.push(candidate);};
   pc.onconnectionstatechange=()=>{if(cancelled)return;const state=pc.connectionState;if(state==='connected'){setPlayerStatus('live');if(connectionTimer){clearTimeout(connectionTimer);connectionTimer=undefined;}if(retryTimer){clearTimeout(retryTimer);retryTimer=undefined;}}else if(state==='failed'){setPlayerStatus('retrying');reconnect(500);}else if(state==='disconnected'){setPlayerStatus('retrying');reconnect(3000);}};
   for(const track of options.stream!.getVideoTracks()){try{await track.applyConstraints({width:{ideal:960,max:1280},height:{ideal:720,max:960},frameRate:{ideal:CAMERA_MAX_FPS,max:CAMERA_MAX_FPS}});}catch{/* Capture constraints may be partially unsupported. */}const sender=pc.addTrack(track,options.stream!);await applySenderLimits(sender);}await pc.setLocalDescription(await pc.createOffer());if(cancelled)return;
   transmit({type:'offer',sdp:pc.localDescription?.sdp,generation:current.generation});offered=true;early.forEach(candidate=>transmit({type:'candidate',generation:current.generation,candidate}));
   connectionTimer=setTimeout(()=>{connectionTimer=undefined;if(!cancelled&&pc.connectionState!=='connected'){setPlayerStatus('retrying');reconnect(0);}},10000);
  }catch{if(!cancelled){setPlayerStatus('retrying');reconnect();}}};
  void start();return()=>{cancelled=true;if(connectionTimer)clearTimeout(connectionTimer);if(retryTimer)clearTimeout(retryTimer);close(p);if(player.current===p)player.current=null;};
 },[options.role,options.code,options.connected,options.hostConnected,options.stream,retry]);
 // Warm a local video sink once at entry. The source track remains disabled
 // outside reveal; no image is captured or sent until the current reveal is active.
 const relayVideo=useRef<HTMLVideoElement|null>(null);
 useEffect(()=>{if((options.role!=='player'&&!options.shared)||!options.stream)return;
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.autoplay=true;video.setAttribute('playsinline','');video.srcObject=options.stream;
  Object.assign(video.style,{position:'fixed',width:'1px',height:'1px',opacity:'0.01',pointerEvents:'none',left:'0',bottom:'0'});document.body.appendChild(video);relayVideo.current=video;void video.play().catch(()=>{});
  return()=>{if(relayVideo.current===video)relayVideo.current=null;video.pause();video.srcObject=null;video.remove();};
 },[options.role,options.shared,options.stream]);
 // Send the first fresh reveal frame without waiting for ICE or a periodic tick.
 // Keep the lightweight relay running only until the host confirms actual video.
 useEffect(()=>{if((options.role!=='player'&&!options.shared)||!options.reveal||!options.connected||!options.hostConnected||!options.stream||!options.shared&&playerStatus==='live'&&hostVideo)return;
  const video=relayVideo.current;if(!video)return;let active=true,frameId=0,lastSent=0;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');const initialTime=video.currentTime;void video.play().catch(()=>{});
  const tick=()=>{const o=latest.current;if(!active||!o.reveal||!o.connected||!o.hostConnected||document.hidden||!ctx||video.readyState<2||!video.videoWidth||video.currentTime===initialTime||!o.stream?.getVideoTracks().some(t=>t.enabled&&t.readyState==='live')||Date.now()-lastSent<(o.shared?260:100))return;
   const ratio=Math.min(1,480/video.videoWidth,360/video.videoHeight);canvas.width=Math.max(1,Math.round(video.videoWidth*ratio));canvas.height=Math.max(1,Math.round(video.videoHeight*ratio));ctx.drawImage(video,0,0,canvas.width,canvas.height);const frame=canvas.toDataURL('image/jpeg',.65);if(frame.length<85000){latest.current.sendFrame(frame);lastSent=Date.now();}};
  const next=()=>{if(!active)return;tick();if(typeof video.requestVideoFrameCallback==='function')frameId=video.requestVideoFrameCallback(next);};
  if(typeof video.requestVideoFrameCallback==='function')frameId=video.requestVideoFrameCallback(next);
  video.addEventListener('loadeddata',tick);video.addEventListener('timeupdate',tick);const timer=setInterval(tick,options.shared?520:180);
  return()=>{active=false;clearInterval(timer);if(frameId&&typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(frameId);video.removeEventListener('loadeddata',tick);video.removeEventListener('timeupdate',tick);};
 },[options.role,options.shared,options.reveal,options.connected,options.hostConnected,options.stream,playerStatus,hostVideo]);
 useEffect(()=>{if(!options.reveal||!options.connected)setHostVideo(false);},[options.reveal,options.connected]);
 return {streams,states,frames,playerStatus,onSignal,onFrame,reportVideo:(id:string,visible:boolean)=>transmit({type:visible?'video-visible':'video-hidden'},id),retry:()=>setRetry(v=>v+1)};
}
