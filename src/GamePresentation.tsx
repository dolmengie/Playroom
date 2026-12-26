import {useEffect,useRef,useState,useId} from 'react';
import type {CSSProperties} from 'react';
const places:Record<string,[string,string,string,string]> = {
'rice-thief':['park','야외 게임 마당','#d9ecf5','#94be86'],
'spot-difference':['gallery','그림 전시실','#e9edf8','#c8b7ab'],
'missing-card':['table','카드 게임 테이블','#e4eee1','#b1c9ae'],
'night-visitor':['night','달빛 마당','#303b63','#53677b'],
'balloon-pop':['festival','축제 광장','#f8e2ee','#dfc6dc'],
'count-fish':['aquarium','수족관','#c4e8ed','#82b7c7'],
'ringtone':['phone','전화벨 청음 스튜디오','#e9e5f5','#c3cbe1'],
'number-combo':['control','암호 연구실','#d8e6f6','#b0bbd2'],
'clock':['classroom','교실','#f0eddf','#c0cbb2'],
'watermelon-seeds':['picnic','잔디 피크닉','#d9efdf','#a5c28b'],
'target':['range','과녁 연습장','#e6e9ef','#aeb8c9'],
'xylophone':['music','음악실','#f2e5fa','#c7b5d6'],
'fart-count':['comedy','코미디 극장','#f5e5d7','#d7b6a4'],
'can-can':['theater','공연 무대','#e9dff0','#b5a5d3'],
'sprint':['track','육상 경기장','#d8eaf6','#d1a6a0'],
'stepping-stones':['river','강가','#d1ebed','#99c4a6'],
'dance-dance':['dance','댄스 스튜디오','#ddd9f5','#b1afdb'],
'shapes':['classroom','도형 교실','#e4edf4','#b5c7d0'],
'picture-puzzle':['table','퍼즐 작업실','#f5ead8','#c5b99c'],
'who-is-it':['quiz','퀴즈 쇼 스튜디오','#dce5f6','#a3b0d2']};
export function GameBackdrop({id}:{id:string}){
 const [type,label,sky,floor]=places[id]||places['rice-thief'];
 const outdoor=['park','picnic','track','river','festival','night'].includes(type);const uid=useId().replace(/:/g,'_');const night=type==='night';
 return <div className={'jb-backdrop jb-bg-'+type} aria-hidden="true" style={{'--jb-sky':sky,'--jb-floor':floor} as CSSProperties}>
 <svg viewBox="0 0 960 300" preserveAspectRatio="xMidYMid slice" focusable="false">
 <defs><linearGradient id={uid+'sky'} x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor={night?'#78869b':'#fff2d9'}/></linearGradient><linearGradient id={uid+'floor'} x2="0" y2="1"><stop stopColor={floor}/><stop offset="1" stopColor={night?'#273f50':'#738e77'}/></linearGradient><radialGradient id={uid+'light'}><stop stopColor="#fff5d6" stopOpacity=".55"/><stop offset="1" stopColor="#fff5d6" stopOpacity="0"/></radialGradient></defs><rect width="960" height="300" fill={'url(#'+uid+'sky)'}/><ellipse cx="480" cy="95" rx="510" ry="220" fill={'url(#'+uid+'light)'}/><rect y="211" width="960" height="89" fill={'url(#'+uid+'floor)'}/>
 {outdoor?<g opacity=".55">{type==='night'?<><circle cx="810" cy="45" r="26" fill="#fff2bd"/><circle cx="821" cy="38" r="25" fill={sky}/><path d="M0 180 100 99 160 155 220 111 325 211H0Z" fill="#25354d"/><path d="M740 211V135L835 68 930 135V211" fill="#65708c"/><rect x="807" y="132" width="47" height="49" rx="4" fill="#ffe0a0"/></>:<><path d="M0 171Q103 65 250 172T530 163T960 154V214H0Z" fill="#b1d1bc"/><path d="M0 197Q137 130 308 194T642 185T960 178V215H0Z" fill="#8fb9a5"/><g fill="#fff" opacity=".75"><ellipse cx="135" cy="43" rx="66" ry="16"/><ellipse cx="104" cy="32" rx="31" ry="18"/><ellipse cx="775" cy="53" rx="73" ry="15"/></g></>}{type==='park'||type==='picnic'?<g><path d="M64 200V114M896 200V121" stroke="#927c61" strokeWidth="12"/><g fill="#6caa7e"><circle cx="63" cy="97" r="45"/><circle cx="896" cy="101" r="44"/></g></g>:null}{type==='festival'?<g stroke="#ad789d" strokeWidth="3"><path d="M0 25Q480 130 960 25" fill="none"/>{Array.from({length:12},(_,i)=><path key={i} d={'M'+(25+i*79)+' '+(30+Math.sin(i/11*Math.PI)*51)+'l24 39 23 -36Z'} fill={i%2?'#e3a36e':'#aa8ed3'}/>)}</g>:null}{type==='track'?<g fill="none" stroke="#fff" strokeWidth="3"><path d="M0 232H960M0 260H960M0 288H960"/><path d="M770 211 805 300M780 211 815 300" strokeDasharray="9 7"/></g>:null}{type==='river'?<path d="M0 242Q200 190 430 244T960 235V300H0Z" fill="#74b8cc"/>:null}{type==='picnic'?<path d="M600 232 805 232 855 280 550 280Z" fill="#f3c3ba"/>:null}</g>:<g opacity=".45">
 <path d="M0 211H960" stroke="#fff" strokeWidth="4"/>
 {['gallery','classroom','control','range','quiz'].includes(type)&&<><rect x="42" y="38" width="220" height="121" rx="9" fill="#f8fbff" stroke="#899db7" strokeWidth="5"/><rect x="698" y="38" width="220" height="121" rx="9" fill="#f8fbff" stroke="#899db7" strokeWidth="5"/><path d="M50 145H254M706 145H910" stroke="#bbc9d7" strokeWidth="6"/></>}
 {type==='table'&&<><path d="M55 195H905L950 285H10Z" fill="#fcf4dd" stroke="#b4a88d" strokeWidth="5"/><path d="M70 215H890" stroke="#c9c0ad" strokeWidth="4"/></>}
 {type==='phone'&&<><rect x="330" y="22" width="300" height="172" rx="20" fill="#d8e4f3" stroke="#9ba9c4" strokeWidth="3"/><g fill="none" stroke="#9ba9c4" strokeWidth="3" opacity=".65">{[0,1,2,3,4].map(i=><rect key={i} x={350+i*55} y="44" width="34" height="130" rx="12"/>)}</g><path d="M0 211H960" stroke="#f7f5ff" strokeWidth="4"/></>}
 {type==='living'&&<><rect x="55" y="40" width="190" height="123" rx="8" fill="#c1dce8" stroke="#fff" strokeWidth="8"/><path d="M150 40V163M55 101H245" stroke="#fff" strokeWidth="5"/><rect x="710" y="127" width="200" height="78" rx="22" fill="#b49a90"/></>}
 {type==='aquarium'&&<><path d="M0 38Q120 55 240 38T480 38T720 38T960 38" stroke="#fff" strokeWidth="7" fill="none"/><g fill="#70ad9f"><path d="M44 228Q18 168 50 105Q76 166 44 228M96 228Q105 168 132 135Q142 194 96 228M880 230Q842 157 874 112Q911 166 880 230"/></g><path d="M0 250Q150 232 300 250T600 250T960 250" stroke="#e2dfb4" strokeWidth="15" fill="none"/></>}
 {['music','comedy','theater','dance'].includes(type)&&<><path d="M0 0H155Q100 125 25 206H0ZM960 0H805Q860 125 935 206H960Z" fill={type==='dance'?'#897ec5':'#b378a5'}/><path d="M180 0 340 211H80ZM780 0 880 211H620Z" fill="#fff" opacity=".45"/><path d="M0 250H960M0 280H960" stroke="#fff" strokeWidth="3"/></>}
 {type==='dance'&&<g stroke="#fff" strokeWidth="2"><path d="M360 211 240 300M480 211V300M600 211 720 300"/></g>}
 </g>}
 <g opacity=".15" stroke={night?'#aab8d2':'#4a665c'} strokeWidth="1.3">{[0,1,2,3,4,5,6].map(i=><path key={i} d={'M'+(400+i*25)+' 211L'+(-200+i*230)+' 300'} fill="none"/>)}{[228,253,285].map(y=><path key={y} d={'M0 '+y+'H960'} />)}</g></svg><span className="jb-place-label" aria-hidden="true">{label}</span></div>;
}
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
 const inspect=()=>{if(!active)return;if(el.readyState>=2&&el.videoWidth>0&&el.currentTime!==lastTime){lastTime=el.currentTime;lastFrameAt=Date.now();setPlaying(true);}else if(Date.now()-lastFrameAt>2500){setPlaying(false);const now=Date.now();if(now-lastRetryAt>1500){lastRetryAt=now;refresh();}}};
 let frameId=0;const frameReady=()=>{if(!active)return;inspect();if(typeof el.requestVideoFrameCallback==='function')frameId=el.requestVideoFrameCallback(frameReady);};const ended=()=>setPlaying(false);el.srcObject=stream;for(const t of tracks){t.addEventListener('ended',ended);t.addEventListener('unmute',refresh);}el.addEventListener('loadeddata',refresh);el.addEventListener('loadeddata',inspect);el.addEventListener('timeupdate',inspect);refresh();inspect();if(typeof el.requestVideoFrameCallback==='function')frameId=el.requestVideoFrameCallback(frameReady);const timer=setInterval(inspect,120);
 return()=>{active=false;clearInterval(timer);if(frameId&&typeof el.cancelVideoFrameCallback==='function')el.cancelVideoFrameCallback(frameId);el.removeEventListener('loadeddata',refresh);el.removeEventListener('loadeddata',inspect);el.removeEventListener('timeupdate',inspect);for(const t of tracks){t.removeEventListener('ended',ended);t.removeEventListener('unmute',refresh);}el.pause();el.srcObject=null;};
 },[stream,connected]);
 const visible=connected&&!!stream&&playing;const relayed=connected&&!visible&&!!frame;const notify=useRef(onVideoState);notify.current=onVideoState;useEffect(()=>{notify.current?.(visible,stream);return()=>notify.current?.(false,stream);},[visible,id,stream]);
 return <><video id={id} ref={video} autoPlay playsInline muted onPlaying={()=>{if(video.current?.videoWidth)setPlaying(true);}} className={visible?'jb-camera-live':'jb-camera-hidden'}/>{relayed&&<><img className="jb-camera-relay" src={frame} alt="팀 카메라 영상"/>{onDiagnose?<button type="button" className="jb-camera-relay-label camera-diagnose-open" aria-label="저속 연결 · 카메라 자동진단" onClick={onDiagnose}>저속 연결 · 진단</button>:<small className="jb-camera-relay-label">저속 연결</small>}</>}{!visible&&!relayed&&<div className="jb-camera-placeholder" aria-label={connected?'카메라 영상 없음':emptyLabel}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="31" r="20" fill="currentColor"/><path d="M12 92V83C12 64 29 53 50 53S88 64 88 83V92Z" fill="currentColor"/></svg><span>{connected?(status==='unavailable'?'카메라 사용 안 함':status==='retrying'?'카메라 재연결 중':'카메라 연결 중'):emptyLabel}</span></div>}</>;
}
