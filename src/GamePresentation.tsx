import {useEffect,useRef,useState} from 'react';
export {StageArt as GameBackdrop} from './StageArt';

export function TeamCameraCaption({team,members}:{team:string;members:string[]}){
 const outer=useRef<HTMLDivElement>(null),line=useRef<HTMLSpanElement>(null);
 useEffect(()=>{const el=outer.current,t=line.current;if(!el||!t)return;const fit=()=>{t.style.fontSize='';let size=parseFloat(getComputedStyle(t).fontSize);const available=Math.max(0,el.clientWidth-14);while(t.scrollWidth>available&&size>14){size-=.5;t.style.fontSize=size+'px';}};fit();const ro=new ResizeObserver(fit);ro.observe(el);return()=>ro.disconnect();},[team,members.join('|')]);
 const label=[team,...members].join(' · ');
 return <div ref={outer} className="host-camera-caption jb-fit-caption" title={label} aria-label={label}><span ref={line}><b>{team}</b>{members.length?' · '+members.join(' · '):''}</span></div>;
}
export function CameraFeed({stream,connected,emptyLabel='참석자 없음',id,frame,status,onVideoState,onDiagnose}:{stream?:MediaStream|null;connected:boolean;emptyLabel?:string;id?:string;frame?:string;status?:string;onVideoState?:(visible:boolean,stream?:MediaStream|null)=>void;onDiagnose?:()=>void}){
 const video=useRef<HTMLVideoElement>(null);const [playing,setPlaying]=useState(false);
 useEffect(()=>{const el=video.current;setPlaying(false);if(!connected||!stream||!el)return;
 const tracks=stream.getVideoTracks();let active=true,lastTime=-1,lastFrameAt=Date.now(),lastRetryAt=0;
 const refresh=()=>{if(active){el.muted=true;el.playsInline=true;void el.play().catch(()=>{});}};
 const supportsFrames=typeof el.requestVideoFrameCallback==='function';
 const inspect=(presented=false)=>{if(!active)return;if(el.readyState>=2&&el.videoWidth>0&&(supportsFrames?presented:el.currentTime!==lastTime)){lastTime=el.currentTime;lastFrameAt=Date.now();setPlaying(true);}else if(Date.now()-lastFrameAt>2500){setPlaying(false);const now=Date.now();if(now-lastRetryAt>1500){lastRetryAt=now;refresh();}}};
 const poll=()=>inspect();
 let frameId=0;const frameReady=()=>{if(!active)return;inspect(true);if(typeof el.requestVideoFrameCallback==='function')frameId=el.requestVideoFrameCallback(frameReady);};const ended=()=>setPlaying(false);el.srcObject=stream;for(const t of tracks){t.addEventListener('ended',ended);t.addEventListener('unmute',refresh);}el.addEventListener('loadeddata',refresh);el.addEventListener('loadeddata',poll);el.addEventListener('timeupdate',poll);refresh();inspect();if(typeof el.requestVideoFrameCallback==='function')frameId=el.requestVideoFrameCallback(frameReady);const timer=setInterval(poll,300);
 return()=>{active=false;clearInterval(timer);if(frameId&&typeof el.cancelVideoFrameCallback==='function')el.cancelVideoFrameCallback(frameId);el.removeEventListener('loadeddata',refresh);el.removeEventListener('loadeddata',poll);el.removeEventListener('timeupdate',poll);for(const t of tracks){t.removeEventListener('ended',ended);t.removeEventListener('unmute',refresh);}el.pause();el.srcObject=null;};
 },[stream,connected]);
 const visible=connected&&!!stream&&playing;const relayed=connected&&!visible&&!!frame;const notify=useRef(onVideoState);notify.current=onVideoState;useEffect(()=>{notify.current?.(visible,stream);return()=>notify.current?.(false,stream);},[visible,id,stream]);
 return <><video id={id} ref={video} autoPlay playsInline muted className={visible?'jb-camera-live':'jb-camera-hidden'}/>{relayed&&<><img className="jb-camera-relay" src={frame} alt="팀 카메라 영상"/>{onDiagnose?<button type="button" className="jb-camera-relay-label camera-diagnose-open" aria-label="저속 연결 · 카메라 자동진단" onClick={onDiagnose}>저속 연결 · 진단</button>:<small className="jb-camera-relay-label">공유 영상</small>}</>}{!visible&&!relayed&&<div className="jb-camera-placeholder" aria-label={connected?'카메라 영상 없음':emptyLabel}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="31" r="20" fill="currentColor"/><path d="M12 92V83C12 64 29 53 50 53S88 64 88 83V92Z" fill="currentColor"/></svg><span>{connected?(status==='unavailable'?'카메라 사용 안 함':status==='retrying'?'카메라 재연결 중':'카메라 연결 중'):emptyLabel}</span></div>}</>;
}
