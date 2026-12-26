import {useEffect,useRef,useState} from 'react';
import type {CameraDiagnosis} from './cameraDiagnostics';
type Team={id:string;teamName:string;connected:boolean;isHost?:boolean};
const pathLabel={direct:'WebRTC 직접 연결',turn:'WebRTC TURN 중계',unknown:'경로 미확인'};
const displayLabel={webrtc:'실시간 영상',jpeg:'저속 JPEG 영상',waiting:'영상 대기',idle:'공개 대기'};
export function CameraDiagnosticDialog({teams,read,onClose}:{teams:Team[];read:()=>Record<string,CameraDiagnosis>;onClose:()=>void}){
 const source=useRef(read);source.current=read;
 const [data,setData]=useState(()=>read());const close=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;close.current?.focus();const timer=setInterval(()=>setData(source.current()),1000);return()=>{clearInterval(timer);if(prior?.isConnected)prior.focus();};},[]);
 const remote=teams.filter(t=>!t.isHost);
 return <div className="game-confirm-backdrop"><section className="game-confirm-dialog camera-diagnostic-dialog" role="dialog" aria-modal="true" aria-labelledby="camera-diagnostic-title" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onClose();}else if(e.key==='Tab'){e.preventDefault();close.current?.focus();}}}>
  <h2 id="camera-diagnostic-title">카메라 자동진단</h2>
  <p>사회자 기준으로 2초마다 연결을 확인합니다. 관측 결과이며 공유기 차단 등 근본 원인을 확정하지는 않습니다.</p>
  <div className="camera-diagnostic-list">{remote.length===0?<p>접속한 참가 팀이 없습니다.</p>:remote.map(t=>{const d=t.connected?data[t.id]:undefined;const fresh=d&&Date.now()-d.at<6000?d:undefined;return <article className="camera-diagnostic-team" key={t.id}>
   <header><strong>{t.teamName}</strong><span>{!t.connected?'미접속':fresh?displayLabel[fresh.display]:'진단 중'}</span></header>
   {fresh?<><p className="camera-diagnostic-reason">{fresh.reason}</p><dl>
    <dt>연결 경로</dt><dd>{pathLabel[fresh.path]}{fresh.protocol!=='unknown'?' · '+fresh.protocol.toUpperCase():''}</dd>
    <dt>WebRTC / ICE</dt><dd>{fresh.connection} / {fresh.ice}</dd>
    <dt>TURN</dt><dd>{fresh.turn===null?'미확인':fresh.turn?'후보 설정됨':'사용 불가'}</dd>
    <dt>수신 FPS</dt><dd>{fresh.fps===null?'측정 대기':fresh.fps+' fps'}</dd>
    <dt>WebRTC 수신량</dt><dd>{fresh.kbps===null?'측정 대기':fresh.kbps+' kbps'}</dd>
    <dt>수신 해상도</dt><dd>{fresh.width&&fresh.height?fresh.width+' × '+fresh.height:'측정 대기'}</dd>
    <dt>왕복 지연 (RTT)</dt><dd>{fresh.rttMs===null?'측정 대기':fresh.rttMs+' ms'}</dd>
    <dt>ICE 후보 (관리자/참가자)</dt><dd>{fresh.local.join(', ')||'미확인'} / {fresh.remote.join(', ')||'미확인'}</dd>
    <dt>후보 수집</dt><dd>{fresh.gathering}{fresh.errors.length?' · 오류 '+fresh.errors.join(', '):''}</dd>
   </dl></>:<p>{t.connected?'다음 진단을 기다리는 중입니다.':'팀이 접속하면 자동진단합니다.'}</p>}
  </article>;})}</div>
  <div className="game-confirm-actions"><button ref={close} className="secondary" onClick={onClose}>닫기</button></div>
 </section></div>;
}
