import {useEffect,useRef,useState} from 'react';
export type CameraStatus='connecting'|'live'|'retrying'|'unavailable'|'relay';
import {EarlyCandidates,INITIAL_CONNECT_MS,DISCONNECT_GRACE_MS,retryDelay,createSenderQualityController,createStallMonitor,relayProfile} from './cameraTransport';
import {createTurnResolver,normalizeTurnDiagnostic,type TurnDiagnostic} from './turnConfig';
import {describeCamera,emptyMetrics,summarizeCameraStats,type CameraMetrics,type CameraDiagnosis} from './cameraDiagnostics';
export {ICE_CONFIG} from './turnConfig';
export type CameraSignal={type?:string;generation?:string;sdp?:string;candidate?:RTCIceCandidateInit;turnDiagnostic?:TurnDiagnostic};
type Peer={pc:RTCPeerConnection;generation:string;pending:RTCIceCandidateInit[];startedAt:number;disconnectedAt?:number;quality?:ReturnType<typeof createSenderQualityController>;diagnostics?:{turn:boolean;hostTurn:TurnDiagnostic;playerTurn:TurnDiagnostic;errors:number[];visible:boolean;metrics:CameraMetrics;statsAvailable:boolean;statsAt:number}};
type Options={shared?:boolean;role?:'host'|'player';code?:string;token?:string;connected:boolean;hostConnected:boolean;reveal:boolean;stream:MediaStream|null;participantIds:string[];send:(signal:CameraSignal,targetId?:string)=>void;sendFrame:(frame:string)=>void};
export function useRoomCamera(options:Options){
 const latest=useRef(options);latest.current=options;
 const host=useRef<Record<string,Peer>>({}),player=useRef<Peer|null>(null),serial=useRef<Promise<void>>(Promise.resolve()),generation=useRef(0);
 const [streams,setStreams]=useState<Record<string,MediaStream>>({}),[states,setStates]=useState<Record<string,CameraStatus>>({}),[frames,setFrames]=useState<Record<string,{url:string;at:number}>>({}),[playerStatus,setPlayerStatus]=useState<CameraStatus>('unavailable');
 const earlyCandidates=useRef(new EarlyCandidates()),retired=useRef(new Map<string,string[]>()),streamGeneration=useRef(new WeakMap<MediaStream,string>()),connectionEpoch=useRef(0),turn=useRef(createTurnResolver()),retryAttempt=useRef(0),requested=useRef(false);
 const diagnosticPeers=useRef<Record<string,CameraDiagnosis>>({}),diagnosticInputs=useRef({states,frames});diagnosticInputs.current={states,frames};
 const [retry,setRetry]=useState(0);const [hostVideo,setHostVideo]=useState(false);
 const cameraCount=()=>latest.current.participantIds.length+(latest.current.shared&&latest.current.role==='host'?1:0);
 const stalls=useRef<ReturnType<typeof createStallMonitor>|null>(null);
 useEffect(()=>{stalls.current?.resetSamples();},[options.reveal]);
 const transmit=(s:CameraSignal,id?:string)=>latest.current.send(s,id);
 const close=(p?:Peer|null)=>{if(p){p.pc.onconnectionstatechange=null;p.pc.onicecandidate=null;p.pc.ontrack=null;p.pc.onicecandidateerror=null;p.pc.close();}};
 const onSignal=(signal:CameraSignal,from?:string)=>{
  const scope=latest.current.code,token=latest.current.token,epoch=connectionEpoch.current;
  serial.current=serial.current.then(async()=>{
   const o=latest.current;if(!o.connected||o.code!==scope||o.token!==token||epoch!==connectionEpoch.current||!signal)return;
   if(o.role==='player'){
    if(signal.type==='recover-video'){
     const p=player.current;
     if(!p||p.generation!==signal.generation||p.pc.connectionState!=='connected'||requested.current
      ||!o.reveal||!o.hostConnected||document.hidden||!o.stream?.getVideoTracks().some(t=>t.enabled&&!t.muted&&t.readyState==='live'))return;
     requested.current=true;setRetry(v=>v+1);return;
    }
    if(signal.type==='request-offer'){const p=player.current;if(requested.current||!o.stream||signal.generation&&p?.generation!==signal.generation||p&&(['disconnected','failed'].includes(p.pc.connectionState)||Date.now()-p.startedAt<INITIAL_CONNECT_MS))return;requested.current=true;setRetry(v=>v+1);return;}
    if(signal.type==='video-visible'||signal.type==='video-hidden'){if(!signal.generation||signal.generation===player.current?.generation)setHostVideo(signal.type==='video-visible');return;}
    const p=player.current;if(!p||(signal.generation&&signal.generation!==p.generation))return;
    if(signal.type==='answer'&&p.pc.signalingState==='have-local-offer'){await p.pc.setRemoteDescription({type:'answer',sdp:signal.sdp});void p.quality?.refresh(true).catch(()=>{});for(const c of p.pending.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});}
    else if(signal.candidate){if(p.pc.remoteDescription)await p.pc.addIceCandidate(signal.candidate).catch(()=>{});else if(p.pending.length<64)p.pending.push(signal.candidate);}
    return;
   }
   if(o.role!=='host'||!from||!o.participantIds.includes(from))return;
   if(signal.type==='camera-unavailable'){setStates(s=>({...s,[from]:'unavailable'}));return;}
   if(signal.type==='offer'){
    const gen=signal.generation||'';if(!gen||gen.length>64||host.current[from]?.generation===gen||retired.current.get(from)?.includes(gen))return;
    const {config,diagnostic}=await turn.current.getWithDiagnostic(scope,token);if(epoch!==connectionEpoch.current||latest.current.code!==scope||latest.current.token!==token||!latest.current.connected||!latest.current.participantIds.includes(from))return;
    const previous=host.current[from];if(previous){retired.current.set(from,[...(retired.current.get(from)||[]),previous.generation].slice(-8));close(previous);setStreams(s=>{const next={...s};delete next[from];return next;});}
    const pc=new RTCPeerConnection(config),p:Peer={pc,generation:gen,pending:earlyCandidates.current.take(from,gen),startedAt:Date.now(),diagnostics:{hostTurn:diagnostic,playerTurn:normalizeTurnDiagnostic(signal.turnDiagnostic),turn:!!config.iceServers?.some(s=>(Array.isArray(s.urls)?s.urls:[s.urls]).some(u=>/^turns?:/.test(u))),errors:[],visible:false,metrics:emptyMetrics(),statsAvailable:false,statsAt:0}};host.current[from]=p;
    pc.onicecandidateerror=e=>{const errors=p.diagnostics?.errors;if(errors&&Number.isInteger(e.errorCode)&&e.errorCode>=300&&e.errorCode<=799&&!errors.includes(e.errorCode)&&errors.length<8)errors.push(e.errorCode);};
    setStates(s=>({...s,[from]:'connecting'}));
    pc.onicecandidate=e=>{if(e.candidate&&p.generation)transmit({type:'candidate',generation:p.generation,candidate:e.candidate.toJSON()},from);};
    pc.ontrack=e=>{if(host.current[from]!==p)return;const stream=e.streams[0]||new MediaStream([e.track]);streamGeneration.current.set(stream,p.generation);setStreams(s=>({...s,[from]:stream}));};
    pc.onconnectionstatechange=()=>{if(host.current[from]!==p)return;const state=pc.connectionState;setStates(s=>({...s,[from]:state==='connected'?'live':state==='failed'||state==='disconnected'?'retrying':'connecting'}));if(state==='disconnected')p.disconnectedAt??=Date.now();else p.disconnectedAt=undefined;};
    await pc.setRemoteDescription({type:'offer',sdp:signal.sdp});for(const c of p.pending.splice(0))await pc.addIceCandidate(c).catch(()=>{});if(host.current[from]!==p||epoch!==connectionEpoch.current||latest.current.code!==scope||latest.current.token!==token||!latest.current.connected)return;await pc.setLocalDescription(await pc.createAnswer());
    if(host.current[from]===p&&epoch===connectionEpoch.current&&latest.current.code===scope&&latest.current.token===token&&latest.current.connected)transmit({type:'answer',sdp:pc.localDescription?.sdp,generation:p.generation},from);
   }else if(signal.candidate){const p=host.current[from];if(!p||signal.generation!==p.generation){if(signal.generation&&!retired.current.get(from)?.includes(signal.generation))earlyCandidates.current.add(from,signal.generation,signal.candidate);return;}if(p.pc.remoteDescription)await p.pc.addIceCandidate(signal.candidate).catch(()=>{});else if(p.pending.length<64)p.pending.push(signal.candidate);}
  }).catch(()=>{if(epoch!==connectionEpoch.current||latest.current.code!==scope||latest.current.token!==token)return;if(from)setStates(s=>({...s,[from]:'retrying'}));else setPlayerStatus('retrying');});
 };
 const onFrame=(from:string,url:string)=>{if((latest.current.role!=='host'&&!latest.current.shared)||!latest.current.reveal||!latest.current.participantIds.includes(from)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url)||url.length>85000)return;setFrames(s=>({...s,[from]:{url,at:Date.now()}}));};
 useEffect(()=>{if(options.role!=='host'&&!options.shared)return;return()=>{Object.values(host.current).forEach(close);host.current={};earlyCandidates.current.clear();retired.current.clear();setStreams({});setStates({});setFrames({});};},[options.role,options.shared,options.code,options.token,options.connected]);
 useEffect(()=>()=>{connectionEpoch.current++;},[options.code,options.token,options.connected]);
 // Sample the host's existing peer connections without sending diagnostics over
 // the network or causing a game-screen render. At most one stats call per peer.
 useEffect(()=>{
  diagnosticPeers.current={};
  if(options.role!=='host'||!options.connected)return;
  const monitor=createStallMonitor();stalls.current=monitor;
  document.addEventListener('visibilitychange',monitor.resetSamples);
  let stopped=false;const inflight=new Set<Peer>();
  const update=(id:string,p?:Peer)=>{
   if(stopped||host.current[id]!==p||!latest.current.participantIds.includes(id))return;
   const {states,frames}=diagnosticInputs.current,d=p?.diagnostics,now=Date.now(),statsFresh=!!d?.statsAvailable&&now-d.statsAt<6000;
   diagnosticPeers.current[id]=describeCamera({connection:p?.pc.connectionState??'none',ice:p?.pc.iceConnectionState??'new',gathering:p?.pc.iceGatheringState??'new',turn:d?.turn??null,hostTurn:d?.hostTurn,playerTurn:d?.playerTurn,errors:d?.errors??[],metrics:statsFresh?d!.metrics:emptyMetrics(),reveal:latest.current.reveal,visible:!!d?.visible,jpeg:!!frames[id]&&now-frames[id].at<3500,unavailable:states[id]==='unavailable',ageMs:p?now-p.startedAt:0,statsAvailable:statsFresh,at:now});
  };
  const tick=()=>{
   const ids=new Set(latest.current.participantIds);
   monitor.retain(ids);
   for(const id of Object.keys(diagnosticPeers.current))if(!ids.has(id))delete diagnosticPeers.current[id];
   for(const id of ids){
    const p=host.current[id];update(id,p);
    if(!p?.diagnostics||inflight.has(p))continue;
    inflight.add(p);
    Promise.resolve().then(()=>p.pc.getStats()).then(report=>{
     if(stopped||host.current[id]!==p)return;
     const d=p.diagnostics!;const rows:unknown[]=[];report.forEach(s=>rows.push(s));d.metrics=summarizeCameraStats(rows,d.metrics.counter);d.statsAvailable=true;d.statsAt=Date.now();
     const o=latest.current,now=d.statsAt;
     const eligible=o.connected&&o.hostConnected&&o.reveal&&!document.hidden&&o.participantIds.includes(id)
      &&p.pc.connectionState==='connected'&&now-p.startedAt>=INITIAL_CONNECT_MS&&diagnosticInputs.current.states[id]!=='unavailable';
     // A recent camera JPEG confirms the source is still producing frames.
     const fallback=diagnosticInputs.current.frames[id];
     const canRepair=!d.visible&&!!fallback&&now-fallback.at<2500;
     if(monitor.sample(id,p.generation,d.metrics.counter,now,eligible,canRepair)){
      transmit({type:'recover-video',generation:p.generation},id);
     }
    }).catch(()=>{if(!stopped&&host.current[id]===p){monitor.sample(id,p.generation,null,Date.now(),false,false);p.diagnostics!.metrics=emptyMetrics();p.diagnostics!.statsAvailable=false;}}).finally(()=>{inflight.delete(p);update(id,p);});
   }
   for(const p of inflight)if(!Object.values(host.current).includes(p))inflight.delete(p);
  };
  tick();const timer=setInterval(tick,2000);return()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',monitor.resetSamples);stalls.current=null;diagnosticPeers.current={};};
 },[options.role,options.code,options.token,options.connected]);

 const ids=options.participantIds.join('|');
 useEffect(()=>{if(options.role!=='host'&&!options.shared)return;const keep=new Set(latest.current.participantIds);earlyCandidates.current.retain(keep);for(const id of retired.current.keys())if(!keep.has(id))retired.current.delete(id);for(const id of Object.keys(host.current)){if(!keep.has(id)){close(host.current[id]);delete host.current[id];}}setStreams(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});setStates(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});setFrames(s=>{const entries=Object.entries(s).filter(([id])=>keep.has(id));return entries.length===Object.keys(s).length?s:Object.fromEntries(entries);});},[options.role,options.shared,ids]);
 useEffect(()=>{if(options.role!=='host'||!options.connected)return;const ask=()=>{for(const id of latest.current.participantIds){const p=host.current[id];if(!p||['failed','closed'].includes(p.pc.connectionState)||p.pc.connectionState==='disconnected'&&Date.now()-(p.disconnectedAt??Date.now())>=DISCONNECT_GRACE_MS)transmit({type:'request-offer',generation:p?.generation},id);}};ask();const timer=setInterval(ask,2500);return()=>clearInterval(timer);},[options.role,options.code,options.connected,ids]);
 useEffect(()=>{if((options.role!=='host'&&!options.shared)||options.reveal)return;setFrames({});},[options.role,options.shared,options.reveal]);
 useEffect(()=>{if((options.role!=='host'&&!options.shared)||!options.reveal)return;const timer=setInterval(()=>setFrames(s=>{const next=Object.fromEntries(Object.entries(s).filter(([,v])=>Date.now()-v.at<3500));return Object.keys(next).length===Object.keys(s).length?s:next;}),1500);return()=>clearInterval(timer);},[options.role,options.shared,options.reveal]);
 useEffect(()=>()=>turn.current.clear(),[options.code,options.token]);
 useEffect(()=>{retryAttempt.current=0;requested.current=false;},[options.code,options.token,options.stream]);
 useEffect(()=>{
  if(options.role!=='player'||!options.connected||!options.hostConnected)return;
  if(!options.stream||!options.stream.getVideoTracks().some(t=>t.readyState==='live')){setPlayerStatus('unavailable');transmit({type:'camera-unavailable'});return;}
  let cancelled=false,watchdog:ReturnType<typeof setTimeout>|undefined,retryTimer:ReturnType<typeof setTimeout>|undefined,qualityTimer:ReturnType<typeof setInterval>|undefined,p:Peer|null=null;
  requested.current=false;setHostVideo(false);
  const stopTimers=()=>{if(watchdog)clearTimeout(watchdog);if(retryTimer)clearTimeout(retryTimer);watchdog=retryTimer=undefined;};
  const reconnect=(grace=0)=>{if(cancelled||retryTimer)return;requested.current=true;setPlayerStatus('retrying');retryTimer=setTimeout(()=>{retryTimer=undefined;if(!cancelled&&p?.pc.connectionState!=='connected'){retryAttempt.current++;setRetry(v=>v+1);}else requested.current=false;},grace+retryDelay(retryAttempt.current));};
  const start=async()=>{try{
   requested.current=true;setPlayerStatus('connecting');
   const {config,diagnostic}=await turn.current.getWithDiagnostic(options.code,options.token);if(cancelled)return;
   const pc=new RTCPeerConnection(config);p={pc,generation:Date.now()+'-'+(++generation.current),pending:[],startedAt:Date.now()};player.current=p;
   const current=p;const early:RTCIceCandidateInit[]=[];let offered=false;
   const quality=createSenderQualityController(pc,()=>!cancelled&&player.current===current&&pc.connectionState!=='closed',report=>{const rows:unknown[]=[];report.forEach(s=>rows.push(s));return summarizeCameraStats(rows).path;},cameraCount);
   current.quality=quality;qualityTimer=setInterval(()=>{if(pc.connectionState==='connected')void quality.refresh().catch(()=>{});},2000);
   watchdog=setTimeout(()=>{watchdog=undefined;if(!cancelled&&pc.connectionState!=='connected')reconnect();},INITIAL_CONNECT_MS);
   pc.onicecandidate=e=>{if(!e.candidate||cancelled)return;const candidate=e.candidate.toJSON();if(offered)transmit({type:'candidate',generation:current.generation,candidate});else if(early.length<64)early.push(candidate);};
   pc.onconnectionstatechange=()=>{if(cancelled)return;const state=pc.connectionState;if(state==='connected'){stopTimers();retryAttempt.current=0;requested.current=false;setPlayerStatus('live');void quality.refresh().catch(()=>{});}else if(state==='failed'||state==='disconnected'){setPlayerStatus('retrying');if(watchdog){clearTimeout(watchdog);watchdog=undefined;}reconnect(state==='disconnected'?DISCONNECT_GRACE_MS:0);}};
   for(const t of options.stream!.getVideoTracks())pc.addTrack(t,options.stream!);
   void quality.refresh(true).catch(()=>{});
   await pc.setLocalDescription(await pc.createOffer());if(cancelled)return;
   transmit({type:'offer',sdp:pc.localDescription?.sdp,generation:current.generation,turnDiagnostic:diagnostic});offered=true;early.forEach(candidate=>transmit({type:'candidate',generation:current.generation,candidate}));
  }catch{if(!cancelled)reconnect();}};void start();
  return()=>{cancelled=true;stopTimers();if(qualityTimer)clearInterval(qualityTimer);close(p);if(player.current===p)player.current=null;requested.current=false;};
 },[options.role,options.code,options.token,options.connected,options.hostConnected,options.stream,retry]);
 // Warm a local video sink once at entry. The source track remains disabled
 // outside reveal; no image is captured or sent until the current reveal is active.
 const relay=relayProfile(!!options.shared,cameraCount());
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
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');let lastFrameTime=video.currentTime;void video.play().catch(()=>{});
  const tick=()=>{const o=latest.current;if(!active||!o.reveal||!o.connected||!o.hostConnected||document.hidden||!ctx||video.readyState<2||!video.videoWidth||video.currentTime===lastFrameTime||!o.stream?.getVideoTracks().some(t=>t.enabled&&!t.muted&&t.readyState==='live')||Date.now()-lastSent<relay.interval)return;
   const ratio=Math.min(1,relay.width/video.videoWidth,relay.height/video.videoHeight);canvas.width=Math.max(1,Math.round(video.videoWidth*ratio));canvas.height=Math.max(1,Math.round(video.videoHeight*ratio));ctx.drawImage(video,0,0,canvas.width,canvas.height);const frame=canvas.toDataURL('image/jpeg',relay.quality);if(frame.length<85000){latest.current.sendFrame(frame);lastSent=Date.now();lastFrameTime=video.currentTime;}};
  // A media clock can advance while the image is frozen. Prefer actual frames.
  const next=()=>{if(!active)return;tick();frameId=video.requestVideoFrameCallback(next);};
  let timer:ReturnType<typeof setInterval>|undefined;
  if(typeof video.requestVideoFrameCallback==='function')frameId=video.requestVideoFrameCallback(next);
  else{
   video.addEventListener('loadeddata',tick);video.addEventListener('timeupdate',tick);
   timer=setInterval(tick,relay.interval);
  }
  return()=>{active=false;clearInterval(timer);if(frameId&&typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(frameId);video.removeEventListener('loadeddata',tick);video.removeEventListener('timeupdate',tick);};
 },[options.role,options.shared,options.reveal,options.connected,options.hostConnected,options.stream,playerStatus,hostVideo,relay.interval]);
 useEffect(()=>{if(!options.reveal||!options.connected)setHostVideo(false);},[options.reveal,options.connected]);
 return {streams,states,frames,playerStatus,onSignal,onFrame,readDiagnostics:()=>({...diagnosticPeers.current}),reportVideo:(id:string,visible:boolean,stream?:MediaStream|null)=>{const gen=stream?streamGeneration.current.get(stream):undefined;if(gen&&gen===host.current[id]?.generation){const d=host.current[id].diagnostics;if(d)d.visible=visible;transmit({type:visible?'video-visible':'video-hidden',generation:gen},id);}},retry:()=>setRetry(v=>v+1)};
}
