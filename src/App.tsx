import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, CircleHelp, Crown, Gamepad2, Image as ImageIcon, LogIn, Pause, Play, RotateCcw, Sparkles, Trophy, Users, Wifi, WifiOff, X } from 'lucide-react';

type PublicRoom={code:string;title:string;status:'LOBBY'|'PLAYING'|'PAUSED'|'ENDED';phase:'WAITING'|'QUESTION'|'REVEALED';questionIndex:number;startedAt:number|null;endsAt:number|null;participants:{id:string;name:string;connected:boolean;score:number}[];answersCount:number;question:{title:string;prompt:string;choices:string[];seconds:number}|null;answer?:number};
type Session={role:'host'|'player';code:string;token:string;participantId?:string;name?:string};
const api=async(path:string,body?:unknown)=>{const r=await fetch(path,{method:body?'POST':'GET',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw new Error(data.error||'요청에 실패했습니다.');return data;};
export default function App(){
 const [screen,setScreen]=useState<'home'|'host'|'player'>('home');const [session,setSession]=useState<Session|null>(null);const [room,setRoom]=useState<PublicRoom|null>(null);const [title,setTitle]=useState('우리 가족 레크리에이션');const [code,setCode]=useState('');const [name,setName]=useState('');const [error,setError]=useState('');const [connected,setConnected]=useState(false);const [seconds,setSeconds]=useState(0);const [selected,setSelected]=useState<number|null>(null);const [submitted,setSubmitted]=useState(false);const [memoriesOpen,setMemoriesOpen]=useState(false);const [memoryIndex,setMemoryIndex]=useState(0);const [memoryPlaying,setMemoryPlaying]=useState(true);const [publicRooms,setPublicRooms]=useState<PublicRoom[]>([]);const [roomsLoading,setRoomsLoading]=useState(false);const socketRef=useRef<WebSocket|null>(null);
 const isHost=session?.role==='host';
 const pendingMessagesRef=useRef<string[]>([]);
 useEffect(()=>{
  if(!session)return;
  let disposed=false;
  let retryTimer:number|undefined;
  const connect=()=>{
   if(disposed)return;
   const protocol=location.protocol==='https:'?'wss:':'ws:';
   const ws=new WebSocket(`${protocol}//${location.host}/api/rooms/${session.code}/ws?token=${encodeURIComponent(session.token)}`);
   socketRef.current=ws;
   ws.onopen=()=>{
    if(disposed){ws.close();return;}
    setConnected(true);
    setError('');
    const queued=pendingMessagesRef.current.splice(0);
    for(let i=0;i<queued.length;i++){
     if(ws.readyState===WebSocket.OPEN)ws.send(queued[i]);
     else {pendingMessagesRef.current.unshift(...queued.slice(i));break;}
    }
   };
   ws.onclose=()=>{
    if(socketRef.current===ws)socketRef.current=null;
    setConnected(false);
    if(!disposed)retryTimer=window.setTimeout(connect,1500);
   };
   ws.onerror=()=>{setConnected(false);ws.close();};
   ws.onmessage=e=>{
    try{
     const m=JSON.parse(e.data);
     if(m.type==='STATE'){setRoom(m.room);if(m.room.phase!=='QUESTION')setSubmitted(false);if(m.room.status==='ENDED'&&session.role==='player'){window.setTimeout(()=>{setSession(null);setRoom(null);setScreen('home');setSelected(null);setSubmitted(false);setError('사회자가 게임방을 종료했습니다.');},1200);}}
     else if(m.type==='ERROR')setError(m.message||'게임 명령을 처리하지 못했습니다.');
    }catch{setError('서버 응답을 읽지 못했습니다. 연결을 다시 확인해주세요.');}
   };
  };
  connect();
  return()=>{
   disposed=true;
   if(retryTimer!==undefined)window.clearTimeout(retryTimer);
   const ws=socketRef.current;
   socketRef.current=null;
   ws?.close();
   setConnected(false);
  };
 },[session]);
 useEffect(()=>{setSelected(null);setSubmitted(false);},[room?.questionIndex]);
 useEffect(()=>{if(screen!=='home')return;let active=true;const load=async()=>{try{setRoomsLoading(true);const data=await api('/api/rooms');if(active)setPublicRooms(data.rooms||[]);}catch{}finally{if(active)setRoomsLoading(false);}};void load();const id=window.setInterval(load,4000);return()=>{active=false;window.clearInterval(id);};},[screen]);
 useEffect(()=>{if(!memoriesOpen||!memoryPlaying)return;const id=window.setInterval(()=>setMemoryIndex(i=>(i+1)%4),5200);return()=>window.clearInterval(id);},[memoriesOpen,memoryPlaying]);
 useEffect(()=>{if(!room?.endsAt||room.phase!=='QUESTION'){setSeconds(0);return;}const tick=()=>setSeconds(Math.max(0,Math.ceil((room.endsAt!-Date.now())/1000)));tick();const id=window.setInterval(tick,250);return()=>clearInterval(id);},[room?.endsAt,room?.phase]);
 const send=(type:string,extra:object={})=>{
  const message=JSON.stringify({type,...extra});
  const ws=socketRef.current;
  if(ws?.readyState===WebSocket.OPEN){ws.send(message);return;}
  pendingMessagesRef.current.push(message);
  setError('실시간 연결 복구 중입니다. 연결되면 명령을 자동으로 전송합니다.');
 };
 const createRoom=async()=>{try{setError('');const data=await api('/api/rooms',{title});setSession({role:'host',code:data.code,token:data.hostToken});setScreen('host');}catch(e){setError((e as Error).message);}};
 const joinRoom=async(selectedCode=code)=>{try{setError('');if(!name.trim()){setError('참가자 이름을 입력해주세요.');return;}const data=await api(`/api/rooms/${selectedCode}/join`,{name});setSession({role:'player',code:selectedCode,token:data.token,participantId:data.participantId,name});setRoom(data.room);setScreen('player');}catch(e){setError((e as Error).message);}};
 const leave=()=>{const current=session;if(current?.role==='host'){void fetch(`/api/rooms/${current.code}/end`,{method:'POST',headers:{authorization:`Bearer ${current.token}`}}).catch(()=>{});}socketRef.current?.close(1000,'left room');setSession(null);setRoom(null);setScreen('home');setSelected(null);setSubmitted(false);};
 const question=room?.question;const progress=room?Math.min(100,((room.questionIndex+1)/3)*100):0;
 return <main className="app"><header className="topbar"><button className="brand" onClick={leave}><span className="brand-icon"><Gamepad2 size={20}/></span><span>PLAYROOM</span></button><div className="top-right"><button className="memory-open" onClick={()=>{setMemoryIndex(0);setMemoryPlaying(true);setMemoriesOpen(true);}}><ImageIcon size={15}/> 추억 보기</button>{session&&<span className={`connection ${connected?'online':''}`}>{connected?<Wifi size={14}/>:<WifiOff size={14}/>} {connected?'연결됨':'연결 중'}</span>}<span className="beta">BETA</span></div></header>
 {screen==='home'&&<section className="hero"><div className="eyebrow"><Sparkles size={14}/> REAL-TIME EVENT PLAY</div><h1>모두 함께 즐기는<br/><em>우리만의 게임방</em></h1><p className="sub">사회자는 진행하고, 참가자는 휴대폰으로 참여하세요.<br/>참가자는 열린 게임방 목록에서 바로 입장할 수 있어요.</p><div className="home-grid"><article className="panel host-panel"><div className="panel-icon purple"><Crown/></div><h2>새 게임 만들기</h2><p>내가 사회자가 되어 게임을 진행합니다.</p><label>행사 이름</label><input value={title} onChange={e=>setTitle(e.target.value)} maxLength={32} placeholder="예: 우리 가족 레크리에이션"/><button className="primary full" onClick={createRoom}><Play size={17} fill="currentColor"/> 게임방 만들기</button></article><article className="panel join-panel"><div className="panel-icon blue"><LogIn/></div><h2>게임 참가하기</h2><p>참가할 게임방을 선택하고 이름을 입력하세요.</p><label>참가자 이름</label><input value={name} onChange={e=>setName(e.target.value)} maxLength={16} placeholder="이름을 입력하세요"/><div className="room-list-head"><label>참여 가능한 게임방</label><span>{publicRooms.length}개</span></div><div className="public-room-list">{roomsLoading&&publicRooms.length===0?<div className="room-list-empty">게임방을 불러오는 중...</div>:publicRooms.length===0?<div className="room-list-empty">현재 열린 게임방이 없습니다.<br/>새 게임을 만들면 여기에 표시됩니다.</div>:publicRooms.map(r=><button className="public-room-item" key={r.code} onClick={()=>joinRoom(r.code)} disabled={!name.trim()}><span className="public-room-info"><strong>{r.title}</strong><small>참가자 {r.participants.length}명</small></span><span className={`room-state ${r.status==='LOBBY'?'waiting':'playing'}`}>{r.status==='LOBBY'?'대기 중':r.status==='PAUSED'?'일시정지':'진행 중'}</span><ChevronRight size={17}/></button>)}</div></article></div>{error&&<div className="error">{error}</div>}<div className="feature-row"><span><Users size={15}/> 최대 50명 참여</span><span><Wifi size={15}/> 실시간 동기화</span><span><Trophy size={15}/> 점수 자동 집계</span></div></section>}
 {screen!=='home'&&room&&<section className="game-layout"><div className="game-heading"><button className="back" onClick={leave}><ArrowLeft size={17}/> 나가기</button></div>
 {isHost?<><div className="game-title"><div className="eyebrow">HOST CONTROL CENTER</div><h1>{room.title}</h1><p>참가자는 홈 화면의 열린 게임방 목록에서 입장할 수 있습니다.</p></div><div className="host-dashboard"><div className="control-main panel"><div className="control-top"><span className="status-pill"><i className={room.status==='PLAYING'?'live-dot':''}/>{room.status==='LOBBY'?'참가자 대기 중':room.status==='PLAYING'?'게임 진행 중':room.status==='PAUSED'?'일시정지':'게임 종료'}</span><span className="round">ROUND {room.questionIndex+1} / 3</span></div>{room.phase==='WAITING'?<div className="waiting-state"><div className="big-icon"><CircleHelp size={34}/></div><h2>다음 문제를 준비했어요</h2><p>시작 버튼을 누르면 모든 참가자에게 문제가 공개됩니다.</p></div>:<div className="question-preview"><div className="eyebrow">{question?.title}</div><h2>{question?.prompt}</h2><div className="answer-preview">{question?.choices.map((c,i)=><div className={`answer-chip ${room.phase==='REVEALED'&&room.answer===i?'correct':''}`} key={i}><b>{String.fromCharCode(65+i)}</b>{c}{room.phase==='REVEALED'&&room.answer===i&&<Check size={16}/>}</div>)}</div>{room.phase==='QUESTION'&&<div className="timer"><span>남은 시간</span><strong>{seconds}s</strong><div className="timer-track"><i style={{width:`${Math.max(0,seconds/(question?.seconds||20)*100)}%`}}/></div></div>}{room.phase==='REVEALED'&&<p className="success-note">정답을 공개했습니다. 정답자에게 100점이 부여됩니다.</p>}</div>}<div className="host-actions">{room.phase==='WAITING'&&<button className="primary" onClick={()=>send('START')}><Play size={17} fill="currentColor"/> 문제 시작</button>}{room.phase==='QUESTION'&&<button className="primary" onClick={()=>send('REVEAL')}><Sparkles size={17}/> 정답 공개</button>}{room.phase==='REVEALED'&&<button className="primary" onClick={()=>send('NEXT')} disabled={room.questionIndex>=2}>다음 문제 <ArrowLeft className="flip" size={17}/></button>}{room.status==='PLAYING'&&<button className="icon-btn" title="일시정지" onClick={()=>send('PAUSE')}><Pause size={17}/></button>}{room.status==='PAUSED'&&<button className="primary" onClick={()=>send('RESUME')}><Play size={17}/> 재개</button>}{room.status!=='ENDED'&&<button className="icon-btn" title="게임 종료" onClick={()=>send('END')}><Trophy size={17}/></button>}<button className="icon-btn" title="처음부터" onClick={()=>send('RESET')}><RotateCcw size={17}/></button></div></div><aside className="panel participants"><div className="section-head"><h3><Users size={17}/> 참가자</h3><b>{room.participants.length}<small> / 50</small></b></div>{room.participants.length===0?<div className="empty">아직 참가자가 없습니다.<br/>참가자는 홈 화면의 게임방 목록에서 입장합니다.</div>:room.participants.map(p=><div className="person" key={p.id}><span className="avatar">{p.name.slice(0,1)}</span><span className="person-name">{p.name}</span><span className={`dot ${p.connected?'connected':''}`}/><b>{p.score}점</b></div>)}</aside></div></>:<><div className="player-heading"><div className="eyebrow">WELCOME, {session?.name?.toUpperCase()}</div><h1>{room.title}</h1><div className="progress"><i style={{width:`${progress}%`}}/></div><div className="player-meta"><span>ROUND {room.questionIndex+1} / 3</span><span>{room.participants.length}명 참여 중</span></div></div><div className="player-card panel">{room.status==='LOBBY'?<div className="waiting-state"><div className="pulse-icon"><Users size={28}/></div><h2>사회자를 기다리는 중이에요</h2><p>게임이 시작되면 문제가 자동으로 나타납니다.</p><div className="waiting-dots"><i/><i/><i/></div></div>:room.status==='ENDED'?<div className="waiting-state"><Trophy size={40}/><h2>게임이 종료되었습니다!</h2><p>함께 즐겨주셔서 감사합니다.</p></div>:<><div className="player-qtop"><span className="status-pill"><i className="live-dot"/> {room.phase==='QUESTION'?'문제 진행 중':'정답 공개'}</span><span className="timer-number">{room.phase==='QUESTION'?`${seconds}s`:'결과'}</span></div><div className="eyebrow">{question?.title}</div><h2 className="player-question">{question?.prompt}</h2><div className="choices">{question?.choices.map((c,i)=><button key={i} className={`choice ${selected===i?'selected':''} ${room.phase==='REVEALED'&&room.answer===i?'correct':''}`} disabled={room.phase!=='QUESTION'||submitted} onClick={()=>setSelected(i)}><b>{String.fromCharCode(65+i)}</b><span>{c}</span>{room.phase==='REVEALED'&&room.answer===i&&<Check size={18}/>}</button>)}</div>{room.phase==='QUESTION'&&!submitted&&<button className="primary full submit" disabled={selected===null||seconds===0} onClick={()=>{send('ANSWER',{choice:selected});setSubmitted(true);}}>답변 제출하기</button>}{submitted&&room.phase==='QUESTION'&&<div className="submitted"><Check size={17}/> 답변을 제출했어요. 결과를 기다려주세요.</div>}{room.phase==='REVEALED'&&<div className={`result-banner ${selected===room.answer?'won':''}`}>{selected===room.answer?'정답이에요! +100점':'정답이 공개되었어요!'}</div>}</>}</div></>}</section>}
 {memoriesOpen&&<div className="memory-overlay" role="dialog" aria-modal="true" aria-label="추억 감상"><section className="memory-viewer"><button className="memory-close" onClick={()=>setMemoriesOpen(false)} aria-label="닫기"><X size={22}/></button><div className="memory-kicker"><Sparkles size={14}/> SOEUN’S LITTLE STORY</div><h2>{memoryIndex===0?'작은 손끝에서 시작된 이야기':memoryIndex===1?'마음속에 있던 세상을 그리다':memoryIndex===2?'서툴러도, 소은이답게':'한 장의 그림이 선물이 되는 순간'}</h2><p className="memory-caption">{memoryIndex===0?'오늘도 소은이는 자신만의 방식으로 세상을 바라봅니다.':memoryIndex===1?'작은 손으로 색을 고르고, 마음을 담아 하나씩 채워갑니다.':memoryIndex===2?'삐뚤빼뚤한 선에도 소은이만의 생각과 이야기가 담겨 있어요.':'누군가에게는 그림 두 장, 우리에게는 오래 간직할 마음 한 조각.'}</p><div className="memory-stage"><img key={memoryIndex} className="story-image" src={memoryIndex===0||memoryIndex===1?'/images/1000019821.webp':'/images/1000019823.webp'} alt="소은이가 직접 그린 그림"/></div><div className="memory-progress"><i style={{width:`${(memoryIndex+1)*25}%`}}/></div><div className="memory-footer"><button className="memory-play" onClick={()=>setMemoryPlaying(v=>!v)} aria-label={memoryPlaying?'일시정지':'재생'}>{memoryPlaying?<Pause size={16}/>:<Play size={16} fill="currentColor"/>}{memoryPlaying?'일시정지':'재생'}</button><span>{memoryPlaying?'이야기가 재생 중이에요':'잠시 멈췄어요'}</span></div><button className="memory-return" onClick={()=>setMemoriesOpen(false)}>닫기</button></section></div>}
 <footer className="footer">PLAYROOM <span>·</span> 함께하는 순간을 더 즐겁게</footer></main>
}
