export interface Env {
  ROOMS: DurableObjectNamespace;
  DB: D1Database;
  ASSETS: Fetcher;
}

type Participant = { id: string; name: string; token: string; joinedAt: number; connected?: boolean; score: number };
type Question = { title: string; prompt: string; choices: string[]; answer: number; seconds: number };
type BrainRound = { startSlot:number; finalSlot:number; swaps:[number,number][]; seconds:number };
const BRAIN_ROUNDS:BrainRound[] = [{startSlot:1,finalSlot:2,swaps:[[1,2],[0,3],[2,0],[3,1]],seconds:18},{startSlot:3,finalSlot:0,swaps:[[3,1],[0,2],[1,0],[2,3],[0,1]],seconds:15},{startSlot:0,finalSlot:3,swaps:[[0,2],[1,3],[2,1],[0,3],[1,2],[3,0]],seconds:12}];
type RoomState = {
  code: string; title: string; hostToken: string; status: 'LOBBY'|'PLAYING'|'PAUSED'|'ENDED';
  phase: 'WAITING'|'QUESTION'|'REVEALED'; questionIndex: number; startedAt: number|null; endsAt: number|null;
  participants: Participant[]; answers: Record<string, number>; questions: Question[]; pausedRemaining?: number|null;
  gameId: string|null; gamePhase:'WAITING'|'MEMORIZE'|'ANSWERING'|'REVEALED'; roundIndex:number; gameAnswers:Record<string,number>;
};
const DEFAULT_QUESTIONS: Question[] = [
  { title: '몸풀기 퀴즈', prompt: '대한민국의 수도는 어디일까요?', choices: ['부산', '서울', '대전', '인천'], answer: 1, seconds: 20 },
  { title: '센스 퀴즈', prompt: '세상에서 가장 큰 코는?', choices: ['멕시코', '하마코', '잠자는 코', '기린코'], answer: 0, seconds: 20 },
  { title: '가족 퀴즈', prompt: '오늘 우리를 한자리에 모이게 한 것은?', choices: ['회의', '가족의 즐거운 시간', '시험', '숙제'], answer: 1, seconds: 25 }
];
const json = (data: unknown, status=200) => new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'access-control-allow-origin':'*' } });
const randomCode = () => String(Math.floor(100000 + Math.random()*900000));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, {headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'}});
    if (url.pathname === '/api/rooms' && request.method === 'GET') {
      const expiry = Date.now() - 24 * 60 * 60 * 1000;
      await env.DB.prepare('UPDATE rooms SET status=? WHERE status=? AND created_at < ?').bind('ended','active',expiry).run();
      const rows = await env.DB.prepare('SELECT code FROM rooms WHERE status=? ORDER BY created_at DESC LIMIT 30').bind('active').all<{code:string}>();
      const rooms = await Promise.all((rows.results || []).map(async row => {
        const response = await env.ROOMS.get(env.ROOMS.idFromName(row.code)).fetch('https://room.internal/summary');
        if (!response.ok) return null;
        const data = await response.json<{room:any}>();
        return data.room;
      }));
      for(const room of rooms){if(room?.status==='ENDED')await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',room.code).run();}
      return json({rooms:rooms.filter((room):room is NonNullable<typeof room> => !!room && room.status !== 'ENDED')});
    }
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const body = await request.json<{title?:string}>().catch(()=>({}));
      let code = '';
      for (let i=0;i<8;i++) { const candidate=randomCode(); const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=?').bind(candidate,'active').first(); if(!exists){code=candidate;break;} }
      if (!code) return json({error:'방 번호를 발급하지 못했습니다. 다시 시도해주세요.'},503);
      await env.DB.prepare('INSERT INTO rooms(code,created_at,status) VALUES(?,?,?)').bind(code,Date.now(),'active').run();
      const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
      const result=await stub.fetch('https://room.internal/create',{method:'POST',body:JSON.stringify({code,title:body.title?.trim()||'새로운 게임'})});
      return new Response(await result.text(),{status:result.status,headers:{'content-type':'application/json'}});
    }
    const joinMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/join$/);
    if(joinMatch && request.method==='POST'){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=?').bind(joinMatch[1],'active').first();
      if(!exists) return json({error:'존재하지 않거나 종료된 게임방입니다.'},404);
      const body=await request.json<{name?:string}>().catch(()=>({}));
      return env.ROOMS.get(env.ROOMS.idFromName(joinMatch[1])).fetch('https://room.internal/join',{method:'POST',body:JSON.stringify({name:body.name})});
    }
    const roomMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/ws$/);
    if(roomMatch){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=?').bind(roomMatch[1],'active').first();
      if(!exists) return json({error:'게임방을 찾을 수 없습니다.'},404);
      const target=new URL('https://room.internal/ws'); target.search=url.search;
      return env.ROOMS.get(env.ROOMS.idFromName(roomMatch[1])).fetch(new Request(target,request));
    }
    const endMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/end$/);
    if(endMatch && request.method==='POST'){
      const result=await env.ROOMS.get(env.ROOMS.idFromName(endMatch[1])).fetch('https://room.internal/end',{method:'POST',headers:{authorization:request.headers.get('authorization')||''}});
      if(result.ok) await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',endMatch[1]).run();
      return result;
    }
    return env.ASSETS.fetch(request);
  }
};

export class RoomDurableObject {
  private state: DurableObjectState;
  // Standard WebSocket API connections are tracked in-memory (getWebSockets is for hibernation sockets).
  private sockets = new Set<WebSocket>();
  constructor(state: DurableObjectState) { this.state=state; }
  private async getState():Promise<RoomState|null>{ return await this.state.storage.get<RoomState>('room') ?? null; }
  private async save(room:RoomState){ await this.state.storage.put('room',room); }
  private broadcast(room:RoomState){ const message=JSON.stringify({type:'STATE',room:this.publicState(room)}); for(const socket of this.sockets){ try{if(socket.readyState===WebSocket.OPEN)socket.send(message);}catch{} } }
  private publicState(room:RoomState){ return {code:room.code,title:room.title,status:room.status,phase:room.phase,questionIndex:room.questionIndex,startedAt:room.startedAt,endsAt:room.endsAt,participants:room.participants.map(({id,name,joinedAt,connected,score})=>({id,name,joinedAt,connected,score})),answersCount:Object.keys(room.answers).length,question:null,answer:undefined,gameId:room.gameId,gamePhase:room.gamePhase,roundIndex:room.roundIndex,roundCount:BRAIN_ROUNDS.length,game:room.gameId==='rice-thief'?{title:'떡 먹은 용만이',description:'떡을 먹은 캐릭터를 기억한 뒤 자리 바꾸기가 끝나면 최종 위치를 선택하세요.',characters:['🐻','🐼','🐻‍❄️','🐨'],startSlot:BRAIN_ROUNDS[room.roundIndex]?.startSlot??0,swaps:room.gamePhase==='ANSWERING'||room.gamePhase==='REVEALED'?BRAIN_ROUNDS[room.roundIndex]?.swaps:[],seconds:BRAIN_ROUNDS[room.roundIndex]?.seconds??15}:null,correctSlot:room.gamePhase==='REVEALED'?BRAIN_ROUNDS[room.roundIndex]?.finalSlot:undefined,gameAnswersCount:Object.keys(room.gameAnswers).length,gameResults:room.gamePhase==='REVEALED'?room.participants.map(p=>({id:p.id,name:p.name,choice:room.gameAnswers[p.id]??null,correct:room.gameAnswers[p.id]===BRAIN_ROUNDS[room.roundIndex]?.finalSlot})):undefined}; }
  async fetch(request:Request):Promise<Response>{
    const url=new URL(request.url);
    if(url.pathname==='/summary' && request.method==='GET'){ const room=await this.getState(); if(!room)return json({error:'게임방이 없습니다.'},404); return json({room:this.publicState(room)}); }
    if(url.pathname==='/create' && request.method==='POST'){
      const body=await request.json<{code:string;title:string}>();
      const room:RoomState={code:body.code,title:body.title,hostToken:crypto.randomUUID(),status:'LOBBY',phase:'WAITING',questionIndex:0,startedAt:null,endsAt:null,participants:[],answers:{},questions:DEFAULT_QUESTIONS,gameId:null,gamePhase:'WAITING',roundIndex:0,gameAnswers:{}};
      await this.save(room); return json({code:room.code,title:room.title,hostToken:room.hostToken});
    }
    if(url.pathname==='/join' && request.method==='POST'){
      const room=await this.getState(); if(!room) return json({error:'게임방이 없습니다.'},404);
      if(room.status==='ENDED') return json({error:'종료된 게임방입니다.'},410);
      const body=await request.json<{name?:string}>(); const name=(body.name||'').trim().slice(0,16);
      if(!name) return json({error:'이름을 입력해주세요.'},400);
      if(room.participants.length>=50) return json({error:'참가 인원이 가득 찼습니다.'},409);
      const p:Participant={id:crypto.randomUUID(),name,token:crypto.randomUUID(),joinedAt:Date.now(),connected:false,score:0};
      room.participants.push(p); await this.save(room); this.broadcast(room);
      return json({participantId:p.id,token:p.token,room:this.publicState(room)});
    }
    if(url.pathname==='/ws'){
      if(request.headers.get('Upgrade')!=='websocket') return new Response('Expected websocket',{status:426});
      const room=await this.getState(); if(!room) return json({error:'게임방이 없습니다.'},404);
      const token=url.searchParams.get('token'); const role=token===room.hostToken?'host':room.participants.some(p=>p.token===token)?'player':null;
      if(!role) return json({error:'인증 정보가 올바르지 않습니다.'},401);
      const pair=new WebSocketPair(); const client=pair[0],server=pair[1]; server.accept(); this.sockets.add(server); server.serializeAttachment({role,participantId:room.participants.find(p=>p.token===token)?.id||null});
      server.addEventListener('message',async event=>{try{const data=JSON.parse(String(event.data)); await this.handleMessage(server,role,data);}catch{server.send(JSON.stringify({type:'ERROR',message:'요청을 처리하지 못했습니다.'}));}});
      server.addEventListener('close',()=>{this.sockets.delete(server);if(role==='host')void this.endRoom();else void this.setConnected(server,false);}); server.addEventListener('error',()=>{this.sockets.delete(server);if(role==='host')void this.endRoom();else void this.setConnected(server,false);});
      await this.setConnected(server,true); const latest=await this.getState(); if(latest) server.send(JSON.stringify({type:'STATE',room:this.publicState(latest)}));
      return new Response(null,{status:101,webSocket:client});
    }
    if(url.pathname==='/end' && request.method==='POST'){
      const room=await this.getState(); if(!room) return json({error:'게임방이 없습니다.'},404);
      if(request.headers.get('authorization')!==`Bearer ${room.hostToken}`) return json({error:'권한이 없습니다.'},401);
      await this.endRoom(); return json({ok:true});
    }
    return json({error:'Not found'},404);
  }
  private async endRoom(){const room=await this.getState();if(!room||room.status==='ENDED')return;room.status='ENDED';await this.save(room);this.broadcast(room);for(const socket of this.sockets){try{socket.close(1000,'Room ended');}catch{}}this.sockets.clear();}
  private async setConnected(socket:WebSocket,connected:boolean){const attachment=socket.deserializeAttachment() as {participantId?:string}|null; if(!attachment?.participantId)return; const room=await this.getState(); if(!room)return; const p=room.participants.find(x=>x.id===attachment.participantId); if(p){p.connected=connected;await this.save(room);this.broadcast(room);}}
  private async handleMessage(socket:WebSocket,role:string,data:any){
    const room=await this.getState();if(!room)return;
    if(data.type==='PING'){socket.send(JSON.stringify({type:'PONG',at:Date.now()}));return;}
    if(role==='host'){
      if(data.type==='SELECT_GAME'){
        if(data.gameId!=='rice-thief'||room.status==='ENDED')return;
        room.gameId='rice-thief';room.gamePhase='WAITING';room.roundIndex=0;room.gameAnswers={};room.status='LOBBY';
      }else if(data.type==='GAME_START'){
        if(!room.gameId||room.status==='ENDED')return;
        room.status='PLAYING';room.gamePhase='MEMORIZE';room.gameAnswers={};room.endsAt=null;
      }else if(data.type==='GAME_SHUFFLE'){
        if(room.status!=='PLAYING'||room.gamePhase!=='MEMORIZE')return;
        room.gamePhase='ANSWERING';room.endsAt=Date.now()+(BRAIN_ROUNDS[room.roundIndex]?.seconds??15)*1000;
      }else if(data.type==='GAME_REVEAL'){
        if(room.gamePhase!=='ANSWERING')return;
        room.gamePhase='REVEALED';room.endsAt=null;
        for(const p of room.participants)if(room.gameAnswers[p.id]===BRAIN_ROUNDS[room.roundIndex]?.finalSlot)p.score+=100;
      }else if(data.type==='GAME_NEXT'){
        if(room.roundIndex>=BRAIN_ROUNDS.length-1)return;
        room.roundIndex++;room.gamePhase='WAITING';room.gameAnswers={};room.endsAt=null;
      }else if(data.type==='GAME_RESET'){
        room.status='LOBBY';room.gameId=null;room.gamePhase='WAITING';room.roundIndex=0;room.gameAnswers={};room.endsAt=null;room.participants.forEach(p=>p.score=0);
      }else if(data.type==='GAME_END'){room.status='ENDED';}
      else if(data.type==='GAME_PAUSE'){
        if(room.status!=='PLAYING')return;room.status='PAUSED';room.pausedRemaining=room.endsAt?Math.max(0,room.endsAt-Date.now()):null;room.endsAt=null;
      }else if(data.type==='GAME_RESUME'){
        if(room.status!=='PAUSED')return;room.status='PLAYING';if(room.pausedRemaining!==null&&room.pausedRemaining!==undefined)room.endsAt=Date.now()+room.pausedRemaining;room.pausedRemaining=null;
      }else{return;}
      await this.save(room);this.broadcast(room);return;
    }
    if(role==='player'&&data.type==='GAME_ANSWER'){
      if(room.status!=='PLAYING'||room.gamePhase!=='ANSWERING'||Date.now()>(room.endsAt||0))return;
      const attachment=socket.deserializeAttachment() as {participantId?:string}|null;
      const p=room.participants.find(x=>x.id===attachment?.participantId);
      if(!p||room.gameAnswers[p.id]!==undefined||!Number.isInteger(data.slot)||data.slot<0||data.slot>3)return;
      room.gameAnswers[p.id]=data.slot;await this.save(room);this.broadcast(room);
    }
  }}
