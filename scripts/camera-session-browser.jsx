// Isolated Chromium fixture. Only synthetic canvases, local ICE and in-page
// signaling. Exercise the same hooks and video component as the result grid.
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useRoomCamera} from '../src/RoomCamera';
import {CameraFeed} from '../src/GamePresentation';

export async function exercise(){
 const ids=Array.from({length:8},(_,i)=>'p'+i);
 const hooks={},offers=[],repairs=[],peers=[],timers=[];
 const Native=window.RTCPeerConnection;
 window.RTCPeerConnection=class extends Native{
  constructor(){super({iceServers:[]});peers.push(this);}
 };
 const streams=ids.map((id,i)=>{
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
  const ctx=canvas.getContext('2d');let n=0;
  timers.push(setInterval(()=>{
   ctx.fillStyle='hsl('+((n++*3+i*30)%360)+' 50% 45%)';ctx.fillRect(0,0,640,480);
   ctx.fillStyle='white';ctx.font='70px Arial';ctx.fillText(id+' '+n,100,210);
  },100));
  const stream=canvas.captureStream(10);
  stream.getVideoTracks()[0].enabled=false;
  return stream;
 });
 let show,jpeg=0;
 function Seat({id,reveal}){
  const host=id==='host',stream=host?null:streams[ids.indexOf(id)];
  useEffect(()=>{if(stream)stream.getVideoTracks()[0].enabled=reveal;},[reveal]);
  const camera=useRoomCamera({
   role:host?'host':'player',connected:true,hostConnected:true,stream,reveal,participantIds:ids,
   send:(signal,target)=>{
    if(signal.type==='offer')offers.push(id);
    if(signal.type==='recover-video')repairs.push(target);
    queueMicrotask(()=>hooks[target||'host']?.onSignal(signal,host?undefined:id));
   },
   sendFrame:url=>{jpeg++;hooks.host.onFrame(id,url);}
  });
  hooks[id]=camera;
  return host&&reveal?<div>{ids.map(k=><CameraFeed key={k} id={k} connected={true}
   frame={camera.frames[k]?.url} stream={camera.streams[k]}
   onVideoState={(v,s)=>camera.reportVideo(k,v,s)} onDiagnose={()=>{}}/>)}</div>:null;
 }
 function Lab(){
  const [reveal,set]=useState(false);show=set;
  return [...ids,'host'].map(id=><Seat key={id} id={id} reveal={reveal}/>);
 }
 const root=createRoot(document.querySelector('main'));
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const active=()=>peers.filter(p=>p.connectionState==='connected');
 const live=()=>document.querySelectorAll('.jb-camera-live').length;
 async function until(label,condition){
  for(let i=0;i<180;i++){if(condition())return;await wait(100);}
  throw Error(JSON.stringify({label,offers,repairs,jpeg,live:live(),connected:active().length}));
 }
 try{
  root.render(<Lab/>);
  await until('eight connections',()=>active().length===16);
  for(let i=1;i<=18;i++){
   show(true);
   await until('reveal '+i,()=>live()===8);
   await wait(350);
   if(i===13){
    const target=active().flatMap(p=>p.getSenders()).find(s=>s.track===streams[4].getVideoTracks()[0]);
    await target.replaceTrack(null); // Leave the JPEG source and ICE alive.
    await until('fallback',()=>!!document.querySelector('#p4 + .jb-camera-relay'));
    await until('targeted recovery',()=>offers.length===9&&live()===8&&active().length===16);
   }
   show(false);await until('exit',()=>live()===0);await wait(300);
  }
  const last=jpeg;await wait(1000);
  const rates=active().flatMap(p=>p.getSenders()).filter(s=>s.track).map(s=>s.getParameters().encodings[0].maxBitrate);
  return {offers,repairs,rates,idleFrames:jpeg-last,connected:active().length};
 }finally{
  root.unmount();timers.forEach(clearInterval);streams.forEach(s=>s.getTracks().forEach(t=>t.stop()));
  peers.forEach(p=>p.close());window.RTCPeerConnection=Native;
 }
}
