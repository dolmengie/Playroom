import {isRoomTheme,roomTheme,type RoomTheme} from '../src/roomTheme';
import {mintTurnDetailed,TURN_TTL_SECONDS} from './cameraTurn';
import { AVAILABLE_GAMES, type BrainGameId } from '../src/brainGames';
import { getChallenge, familyQuestionSeed } from '../src/gameEngine';
import { getDesignedRound, directAnswer } from '../src/roundDesign';
import { briefingSeconds } from '../src/briefingTimeline';
import {soloSeats,validSoloSeat,SHOW_ROUND_FORMAT,RANDOM_GAME_PLAN,isSixGamePlan,assignedRoundGames,createRandomRoundGames,type RoundPlan,type RoundGames,planAllowsGame,planRoundCounts,planCanAdvance,planCanFinish,LEGACY_ROUND_POINTS,scoreDelta,canSetRound,scoreHidden,rankTeams,FINAL_DRUM_MS,type Finale,type RankedTeam} from '../src/showRounds';

export interface Env {
  ROOMS: DurableObjectNamespace;
  DB: D1Database;
  ASSETS: Fetcher;
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
}

type RoomMode = 'recreation'|'game';
type Participant = {
  id: string; teamId: string; teamName: string; members: string[];
  token: string; rejoin?:{hash:string;expiresAt:number;attempts:number}; isHost?:boolean; joinedAt: number; connected?: boolean; score: number;
};
type RoomState = {
  code: string; title: string; hostToken: string; mode?:RoomMode;theme?:RoomTheme;
  status: 'LOBBY'|'PLAYING'|'PAUSED'|'ENDED'; hostConnected?:boolean; hostDisconnectedPause?:boolean;
  startedAt: number|null; endsAt: number|null;
  participants: Participant[]; pausedRemaining?: number|null;
  individual?:boolean; teamNames: string[]; memberRoster: string[];
  gameId: BrainGameId|null;
  gamePhase:'WAITING'|'INTRO'|'MEMORIZE'|'ANSWERING'|'REVEALED'|'TEAM_REVEAL'|'TEAM_CONFIRMED';
  roundIndex:number; gameSeed?:number; questionVersion?:2; roundToken?:string; confirmedAt?:number; confirmedGroups?:{wrong:boolean;correct:boolean}; gameAnswers:Record<string,number>;
  scoredRounds?: string[];
  roundFormat?:typeof SHOW_ROUND_FORMAT; roundPlan?:RoundPlan; roundGames?:RoundGames; eligibleTeams?:string[]; finale?:Finale; finaleAt?:number; finaleDeadline?:number; rankings?:RankedTeam[];
  expiresAt?:number;
  departedTeams?:Record<string,{teamId:string;members:string[];score:number}>;
};
const ANSWER_SECONDS = 15;
// First round includes teaching; later rounds keep only the start slate.
const ROUND_COUNT = 3;
const ROUND_POINTS = LEGACY_ROUND_POINTS;
const GAME_IDS = AVAILABLE_GAMES.map(g=>g.id);
const json = (data: unknown, status=200) => new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store' } });
// Browser-scoped recovery credential: never embed it in public room state
// or localStorage. The worker alone sets/clears the room-specific cookie.
const playerCookieName='__Secure-playroom-player';
const playerCookie=(request:Request)=>request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(playerCookieName+'='))?.slice(playerCookieName.length+1)||'';
const playerAuthorization=(request:Request)=>request.headers.get('authorization')||(playerCookie(request)?'Bearer '+playerCookie(request):'');
const seatCookie=(code:string,token:string,maxAge=86400)=>playerCookieName+'='+token+'; Path=/api/rooms/'+code+'/; Max-Age='+maxAge+'; Secure; HttpOnly; SameSite=Strict';
async function withSeatCookie(response:Response,code:string,clear=false){
 if(!response.ok)return response;
 const headers=new Headers(response.headers);
 if(clear)headers.append('Set-Cookie',seatCookie(code,'',0));
 else{const data=await response.clone().json<{token?:string}>().catch(()=>({} as {token?:string}));if(typeof data.token==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(data.token))headers.append('Set-Cookie',seatCookie(code,data.token));}
 headers.set('Cache-Control','no-store');return new Response(response.body,{status:response.status,headers});
}
const randomCode = () => String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const cleanNames = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((x):x is string=>typeof x==='string').map(x=>x.trim().slice(0,16)).filter(Boolean))].slice(0,12) : [];
const asObject=<T extends object>(value:unknown):T=>value&&typeof value==='object'&&!Array.isArray(value)?value as T:{} as T;

const bytesToHex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,'0')).join('');
const randomHex=(length:number)=>bytesToHex(crypto.getRandomValues(new Uint8Array(length)).buffer);
async function passwordHash(password:string,saltHex:string){
  const salt=new Uint8Array(saltHex.match(/.{2}/g)?.map(v=>parseInt(v,16))??[]);
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},key,256);
  return bytesToHex(bits);
}
async function sha256(value:string){return bytesToHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));}
async function ensureAdminTables(env:Env){
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS admin_credentials (id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, password_hash TEXT NOT NULL, updated_at INTEGER NOT NULL)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)').run();
  const existing=await env.DB.prepare('SELECT id FROM admin_credentials WHERE id=1').first();
  if(!existing){
    const salt=randomHex(16);const hash=await passwordHash('1234',salt);
    await env.DB.prepare('INSERT OR IGNORE INTO admin_credentials(id,salt,password_hash,updated_at) VALUES(1,?,?,?)').bind(salt,hash,Date.now()).run();
  }
}
async function reserveLoginAttempt(env:Env,request:Request){
  const now=Date.now(),key=await sha256(request.headers.get('CF-Connecting-IP')||'local');
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS admin_login_attempts (client_hash TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL)').run();
  await env.DB.prepare('DELETE FROM admin_login_attempts WHERE expires_at<=?').bind(now).run();
  const row=await env.DB.prepare('INSERT INTO admin_login_attempts(client_hash,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(client_hash) DO UPDATE SET attempts=attempts+1, expires_at=CASE WHEN attempts=4 THEN excluded.expires_at ELSE expires_at END WHERE attempts<5 RETURNING attempts').bind(key,now+60000).first<{attempts:number}>();
  return row?key:null;
}
async function issueAdminSession(env:Env){
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').bind(Date.now()).run();
  const token=crypto.randomUUID()+crypto.randomUUID();
  await env.DB.prepare('INSERT INTO admin_sessions(token_hash,expires_at) VALUES(?,?)').bind(await sha256(token),Date.now()+12*60*60*1000).run();
  return token;
}
async function validAdminSession(request:Request,env:Env){
  const header=request.headers.get('authorization')||'';
  const token=header.startsWith('Bearer ')?header.slice(7):'';
  if(!token)return false;
  await ensureAdminTables(env);
  const row=await env.DB.prepare('SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>?').bind(await sha256(token),Date.now()).first();
  return !!row;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, {headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization'}});
    if(url.pathname==='/api/admin/login'&&request.method==='POST'){
      await ensureAdminTables(env);
      const body=await request.json<{password?:string}>().then(value=>asObject<NonNullable<typeof value>>(value)).catch(()=>({}));
      if(typeof body.password!=='string'||body.password.length>128)return json({error:'비밀번호를 입력해주세요.'},400);
      const loginKey=await reserveLoginAttempt(env,request);
      if(!loginKey)return new Response(JSON.stringify({error:'로그인 시도가 너무 많습니다. 1분 뒤 다시 시도해주세요.'}),{status:429,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','retry-after':'60'}});
      const row=await env.DB.prepare('SELECT salt,password_hash FROM admin_credentials WHERE id=1').first<{salt:string;password_hash:string}>();
      if(!row||await passwordHash(body.password,row.salt)!==row.password_hash)return json({error:'관리자 비밀번호가 올바르지 않습니다.'},401);
      await env.DB.prepare('DELETE FROM admin_login_attempts WHERE client_hash=?').bind(loginKey).run();
      return json({token:await issueAdminSession(env),expiresIn:43200});
    }
    if(url.pathname==='/api/admin/change-password'&&request.method==='POST'){
      if(!await validAdminSession(request,env))return json({error:'관리자 로그인이 만료되었습니다. 다시 로그인해주세요.'},401);
      const body=await request.json<{currentPassword?:string;newPassword?:string}>().then(value=>asObject<NonNullable<typeof value>>(value)).catch(()=>({}));
      if(typeof body.currentPassword!=='string'||typeof body.newPassword!=='string'||body.newPassword.length<4||body.newPassword.length>128)return json({error:'새 비밀번호는 4~128자로 입력해주세요.'},400);
      const row=await env.DB.prepare('SELECT salt,password_hash FROM admin_credentials WHERE id=1').first<{salt:string;password_hash:string}>();
      if(!row||await passwordHash(body.currentPassword,row.salt)!==row.password_hash)return json({error:'현재 비밀번호가 올바르지 않습니다.'},401);
      const salt=randomHex(16);const hash=await passwordHash(body.newPassword,salt);
      await env.DB.prepare('UPDATE admin_credentials SET salt=?,password_hash=?,updated_at=? WHERE id=1').bind(salt,hash,Date.now()).run();
      await env.DB.prepare('DELETE FROM admin_sessions').run();
      return json({token:await issueAdminSession(env),expiresIn:43200});
    }
    if(url.pathname==='/api/admin/logout'&&request.method==='POST'){
      if(!await validAdminSession(request,env))return json({error:'관리자 로그인이 만료되었습니다. 다시 로그인해주세요.'},401);
      const header=request.headers.get('authorization')||'';
      const token=header.startsWith('Bearer ')?header.slice(7):'';
      await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(await sha256(token)).run();
      return json({ok:true});
    }
    if(url.pathname==='/api/admin/defaults'&&request.method==='GET'){
      if(!await validAdminSession(request,env))return json({error:'관리자 로그인이 만료되었습니다.'},401);
      return json({memberRoster:"김두환, 김명선, 김민주, 박소은, 김동식, 김소현, 김세연, 김세아",hostMembers:"박종범"});
    }
    const detailMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/details$/);
    if(detailMatch&&request.method==='GET'){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(detailMatch[1],'active',Date.now()-86400000).first();
      if(!exists)return json({error:'존재하지 않거나 종료된 게임방입니다.'},404);
      return env.ROOMS.get(env.ROOMS.idFromName(detailMatch[1])).fetch('https://room.internal/details');
    }
    if (url.pathname === '/api/rooms' && request.method === 'GET') {
      const expiry = Date.now() - 24 * 60 * 60 * 1000;
      const expired=await env.DB.prepare('SELECT code FROM rooms WHERE status=? AND created_at < ?').bind('active',expiry).all<{code:string}>();
      await Promise.allSettled((expired.results||[]).map(async row=>{
        const ended=await env.ROOMS.get(env.ROOMS.idFromName(row.code)).fetch('https://room.internal/admin-end',{method:'POST'});
        if(ended.ok)await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',row.code).run();
      }));
      const rows = await env.DB.prepare('SELECT code FROM rooms WHERE status=? ORDER BY created_at DESC').bind('active').all<{code:string}>();
      const rooms = await Promise.all((rows.results || []).map(async row => {
        const response = await env.ROOMS.get(env.ROOMS.idFromName(row.code)).fetch('https://room.internal/summary').catch(()=>null);
        if (!response?.ok) return null;
        const data = await response.json<{room:any}>();
        return data.room;
      }));
      for(const room of rooms){if(room?.status==='ENDED')await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',room.code).run();}
      return json({rooms:rooms.filter((room):room is NonNullable<typeof room> => !!room && room.status !== 'ENDED')});
    }
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      if(!await validAdminSession(request,env))return json({error:'게임방 생성은 관리자 로그인 후 이용할 수 있습니다.'},401);
      const body = await request.json<{title?:string;individual?:boolean;teamNames?:string[];memberRoster?:string[];mode?:RoomMode;theme?:RoomTheme;hostTeam?:string;hostMembers?:string[];roundFormat?:typeof SHOW_ROUND_FORMAT;roundPlan?:RoundPlan}>().then(value=>asObject<NonNullable<typeof value>>(value)).catch(()=>({}));
      if(body.theme!==undefined&&!isRoomTheme(body.theme))return json({error:'게임방 테마를 확인해주세요.'},400);
      let code = '';
      for (let i=0;i<8;i++) { const candidate=randomCode(); const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=?').bind(candidate).first(); if(!exists){code=candidate;break;} }
      if (!code) return json({error:'방 번호를 발급하지 못했습니다. 다시 시도해주세요.'},503);
      const individual=body.individual===true;
      const roster=cleanNames(body.memberRoster);
      if(individual&&(!Array.isArray(body.memberRoster)||roster.length!==body.memberRoster.length||roster.length<2))return json({error:'개인전은 서로 다른 이름을 2~12개 등록해주세요.'},400);
      const teamNames = individual?soloSeats(roster):[...new Set((Array.isArray(body.teamNames)?body.teamNames:['A팀','B팀','C팀','D팀']).filter((x):x is string=>typeof x==='string').map(x=>x.trim().slice(0,20)).filter(x=>!!x&&!['__proto__','constructor','prototype'].includes(x)))].slice(0,12);
      if(teamNames.length<2)return json({error:'서로 다른 팀 이름을 2개 이상 등록해주세요.'},400);
      if(body.mode!==undefined&&body.mode!=='recreation'&&body.mode!=='game')return json({error:'게임방 모드를 확인해주세요.'},400);
      const mode:RoomMode=body.mode==='game'?'game':'recreation',hostMembers=cleanNames(body.hostMembers),hostTeam=String(body.hostTeam??'').trim(),memberRoster=roster;
      if(individual&&mode==='game'&&!validSoloSeat(roster,teamNames,hostTeam,hostMembers))return json({error:'관리자 본인의 이름을 지정해주세요.'},400);
      if(mode==='game'&&(!teamNames.includes(hostTeam)||!hostMembers.length||memberRoster.length&&hostMembers.some(n=>!memberRoster.includes(n))))return json({error:'관리자 팀과 팀원 명단을 확인해주세요.'},400);
      const inserted=await env.DB.prepare('INSERT OR IGNORE INTO rooms(code,created_at,status) VALUES(?,?,?)').bind(code,Date.now(),'active').run();
      if(!inserted.meta.changes)return json({error:'방 번호가 중복되었습니다. 다시 시도해주세요.'},409);
      const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
      try{
        const result=await stub.fetch('https://room.internal/create',{method:'POST',body:JSON.stringify({code,theme:roomTheme(body.theme),title:typeof body.title==='string'?body.title.trim().slice(0,32)||'박종범의 Brain Survivor':'박종범의 Brain Survivor',individual,teamNames,memberRoster,mode,hostTeam,hostMembers,roundFormat:body.roundFormat===SHOW_ROUND_FORMAT?SHOW_ROUND_FORMAT:undefined,roundPlan:body.roundFormat===SHOW_ROUND_FORMAT&&isSixGamePlan(body.roundPlan)?body.roundPlan:undefined})});
        if(!result.ok)await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',code).run();
        return new Response(await result.text(),{status:result.status,headers:{'content-type':'application/json','cache-control':'no-store'}});
      }catch{
        await stub.fetch('https://room.internal/admin-end',{method:'POST'}).catch(()=>null);
        await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',code).run();
        return json({error:'방 생성에 실패했습니다. 다시 시도해주세요.'},502);
      }
    }
    const joinMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/join$/);
    if(joinMatch && request.method==='POST'){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(joinMatch[1],'active',Date.now()-86400000).first();
      if(!exists) return json({error:'존재하지 않거나 종료된 게임방입니다.'},404);
      const body=await request.json<{teamName?:string;memberNames?:string[];name?:string;resumeToken?:string;recoveryCode?:string}>().then(value=>asObject<NonNullable<typeof value>>(value)).catch(()=>({}));
      const result=await env.ROOMS.get(env.ROOMS.idFromName(joinMatch[1])).fetch('https://room.internal/join',{method:'POST',body:JSON.stringify({teamName:body.teamName,memberNames:Array.isArray(body.memberNames)?body.memberNames:[body.name],resumeToken:body.resumeToken||playerCookie(request),recoveryCode:body.recoveryCode})});return withSeatCookie(result,joinMatch[1]);
    }
    const resumePlayerMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/resume-player$/);
    if(resumePlayerMatch&&request.method==='POST'){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(resumePlayerMatch[1],'active',Date.now()-86400000).first();
      if(!exists)return json({error:'종료된 게임방입니다.'},410);
      const result=await env.ROOMS.get(env.ROOMS.idFromName(resumePlayerMatch[1])).fetch('https://room.internal/resume-player',{method:'POST',headers:{authorization:playerAuthorization(request)}});return withSeatCookie(result,resumePlayerMatch[1]);
    }
    const leaveMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/leave$/);
    if(leaveMatch && request.method==='POST'){
      const result=await env.ROOMS.get(env.ROOMS.idFromName(leaveMatch[1])).fetch('https://room.internal/leave',{method:'POST',headers:{authorization:playerAuthorization(request)}});return withSeatCookie(result,leaveMatch[1],true);
    }
    const recoveryMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/(rejoin-code|rejoin-check)$/);
    if(recoveryMatch&&request.method==='POST'){
      const body=await request.json<{teamId?:string;recoveryCode?:string}>().then(value=>asObject<NonNullable<typeof value>>(value)).catch(()=>({}));
      return env.ROOMS.get(env.ROOMS.idFromName(recoveryMatch[1])).fetch('https://room.internal/'+recoveryMatch[2],{method:'POST',headers:{authorization:request.headers.get('authorization')||''},body:JSON.stringify({teamId:body.teamId,recoveryCode:body.recoveryCode})});
    }
    const turnMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/turn$/);
    if(turnMatch&&request.method==='POST'){
      const code=turnMatch[1],exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(code,'active',Date.now()-86400000).first();
      if(!exists)return json({error:'종료된 게임방입니다.'},410);
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch('https://room.internal/turn',{method:'POST',headers:{authorization:request.headers.get('authorization')||''}});
    }
    const roomMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/ws$/);
    if(roomMatch){
      const exists=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(roomMatch[1],'active',Date.now()-86400000).first();
      if(!exists) return json({error:'게임방을 찾을 수 없습니다.'},404);
      const target=new URL('https://room.internal/ws'); target.search=url.search;
      return env.ROOMS.get(env.ROOMS.idFromName(roomMatch[1])).fetch(new Request(target,request));
    }
    const adminResumeMatch=url.pathname.match(/^\/api\/admin\/rooms\/(\d{6})\/resume$/);
    if(adminResumeMatch&&request.method==='POST'){
      if(!await validAdminSession(request,env))return json({error:'관리자 로그인이 만료되었습니다. 다시 로그인해주세요.'},401);
      const code=adminResumeMatch[1],row=await env.DB.prepare('SELECT code FROM rooms WHERE code=? AND status=? AND created_at>=?').bind(code,'active',Date.now()-24*60*60*1000).first();
      if(!row)return json({error:'종료되었거나 존재하지 않는 게임방입니다.'},404);
      const response=await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch('https://room.internal/admin-resume',{method:'POST'});
      const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');
      return new Response(response.body,{status:response.status,headers});
    }
    const adminEndMatch=url.pathname.match(/^\/api\/admin\/rooms\/(\d{6})\/end$/);
    if(adminEndMatch&&request.method==='POST'){
      if(!await validAdminSession(request,env))return json({error:'관리자 로그인 후 게임방을 종료해주세요.'},401);
      const code=adminEndMatch[1],row=await env.DB.prepare('SELECT code FROM rooms WHERE code=?').bind(code).first();
      if(!row)return json({error:'게임방이 없습니다.'},404);
      const result=await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch('https://room.internal/admin-end',{method:'POST'});
      if(!result.ok)return json({error:'게임방 종료에 실패했습니다.'},502);
      await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',code).run();
      return json({ok:true,code});
    }
    const endMatch=url.pathname.match(/^\/api\/rooms\/(\d{6})\/end$/);
    if(endMatch && request.method==='POST'){
      const result=await env.ROOMS.get(env.ROOMS.idFromName(endMatch[1])).fetch('https://room.internal/end',{method:'POST',headers:{authorization:request.headers.get('authorization')||''}});
      if(result.ok) await env.DB.prepare('UPDATE rooms SET status=? WHERE code=?').bind('ended',endMatch[1]).run();
      return result;
    }
    if(url.pathname==='/api'||url.pathname.startsWith('/api/'))return json({error:'지원하지 않는 API입니다.'},404);
    const asset=await env.ASSETS.fetch(request);
    if(asset.headers.get('content-type')?.includes('text/html')){const headers=new Headers(asset.headers);headers.set('Cache-Control','no-store, max-age=0');return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers});}
    return asset;
  }
};

export class RoomDurableObject {
  private state: DurableObjectState;
  private sockets = new Set<WebSocket>();
  private revokedSockets=new WeakSet<WebSocket>();
  private cameraFrameAt = new WeakMap<WebSocket,number>();
  private socketQuota=new WeakMap<WebSocket,{started:number;count:number}>();
  private commandTail:Promise<unknown>=Promise.resolve();
  private enqueueCommand<T>(work:()=>Promise<T>):Promise<T>{const next=this.commandTail.then(work);this.commandTail=next.catch(()=>{});return next;}
  private turnCache=new Map<string,{expires:number;request:ReturnType<typeof mintTurnDetailed>}>();
  private env?:Env;
  constructor(state: DurableObjectState,env?:Env) {
    this.env=env;
    this.state=state;
    // Standard (non-hibernating) accepted sockets belong to this instance.
    // After a hard restart, persisted connection flags are not live sockets.
    this.state.blockConcurrencyWhile(async()=>{
      const room=await this.getState();
      if(!room||room.status==='ENDED')return;
      if(room.expiresAt&&Date.now()>=room.expiresAt){await this.endRoom();return;}
      let changed=Boolean(room.hostConnected);
      if(room.finale==='drum'){if(Date.now()>=(room.finaleDeadline??Infinity))room.finale='ranked';changed=true;}
      room.hostConnected=false;
      for(const participant of room.participants){
        if(participant.connected)changed=true;
        participant.connected=false;
      }
      if(room.status==='PLAYING'&&room.endsAt!==null){
        // Match the existing host-disconnect policy; crash time is unknown.
        room.pausedRemaining=Math.max(0,room.endsAt-Date.now());
        room.endsAt=null;room.status='PAUSED';room.hostDisconnectedPause=true;
        await this.state.storage.deleteAlarm();
        changed=true;
      }
      if(changed)await this.save(room);
    });
  }
  private async getState():Promise<RoomState|null>{
    const room=await this.state.storage.get<RoomState>('room')??null;
    if(!room)return null;
    room.theme=roomTheme(room.theme);
    room.mode=room.mode??'recreation';room.teamNames=room.teamNames??['A팀','B팀','C팀','D팀'];room.memberRoster=room.memberRoster??[];room.hostConnected=room.hostConnected??false;
    room.participants=(room.participants??[]).map((p:any)=>({...p,teamId:p.teamId??p.id,teamName:p.teamName??p.name??'참가팀',members:p.members??[p.name??'참가자']}));
    room.gameId=room.gameId??null;room.gamePhase=room.gamePhase??'WAITING';room.roundIndex=room.roundIndex??0;room.gameAnswers=room.gameAnswers??{};room.scoredRounds=room.scoredRounds??[];
    return room;
  }
  private async save(room:RoomState){await this.state.storage.put('room',room);if(room.expiresAt&&room.status!=='ENDED')await this.state.storage.setAlarm(Math.min(room.expiresAt,room.status==='PLAYING'&&room.endsAt!==null?room.endsAt:Infinity,room.finale==='drum'?room.finaleDeadline??Infinity:Infinity));}
  private broadcast(room:RoomState){const host=JSON.stringify({type:'STATE',room:this.publicState(room,true)}),player=JSON.stringify({type:'STATE',room:this.publicState(room,false)});for(const socket of this.sockets){try{if(socket.readyState===WebSocket.OPEN)socket.send(socket.deserializeAttachment()?.role==='host'?host:player);}catch{try{if(socket.readyState===WebSocket.OPEN)socket.send(player);}catch{}}}}
  private challenge(room:RoomState){
    if(!room.gameId)return null;
    const c=getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion);
    const d=getDesignedRound(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion);const reveal=['REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'].includes(room.gamePhase);const memory=['missing-card','number-combo','count-fish','can-can','dance-dance','stepping-stones','ringtone','xylophone','fart-count','balloon-pop','spot-difference','watermelon-seeds','target','sprint','picture-puzzle','clock','shapes'].includes(room.gameId);const show=room.gamePhase==='MEMORIZE'||reveal||(!memory&&room.gamePhase==='ANSWERING');const answerSpec=directAnswer(room.gameId,d);const scene=d&&show?{tokens:d.tokens,other:d.other,numbers:d.numbers,motions:d.motions,audio:d.audio,marks:d.marks,references:d.references,clues:d.clues,labels:d.labels}:undefined;
    return {title:room.gameId==='rice-thief'?'떡 먹은 종범이':undefined,prompt:c.prompt,visual:show?c.visual:'',options:answerSpec&&!reveal?[]:c.options,answerSpec,instruction:c.instruction,sequenceLength:room.gameId==='balloon-pop'?d?.numbers?.length:undefined,sequenceMax:room.gameId==='balloon-pop'?d?.marks?.[0]:undefined,seconds:c.seconds,actorCount:c.actorCount,swapWindows:c.swapWindows,startSlot:room.gamePhase==='MEMORIZE'||reveal?(c.startSlot??0):0,swaps:c.swaps??[],scene,correctAnswer:reveal?c.answer:undefined};
  }
  private hasLiveHost(){return [...this.sockets].some(socket=>{try{return socket.readyState===WebSocket.OPEN&&(socket.deserializeAttachment() as any)?.role==='host';}catch{return false;}});}
  private publicState(room:RoomState,host=true){
    const c=room.gameId?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion):null;
    const raw=this.challenge(room);const challenge=raw&&!host&&room.mode!=='game'?{...raw,scene:undefined,visual:'',startSlot:0,swaps:[],swapWindows:undefined}:raw;
    const hidden=scoreHidden(room.roundFormat===SHOW_ROUND_FORMAT,room.roundIndex,room.finale);
    return {theme:roomTheme(room.theme),individual:room.individual,roundFormat:room.roundFormat,roundPlan:room.roundPlan,roundGames:room.roundGames,roundCompleted:isSixGamePlan(room.roundPlan)?planRoundCounts(room.scoredRounds,assignedRoundGames(room.roundPlan,room.roundGames)):undefined,scoredGames:room.roundFormat===SHOW_ROUND_FORMAT?(room.scoredRounds??[]).filter(k=>k.endsWith(':'+room.roundIndex)).map(k=>k.split(':')[0]):undefined,scoresHidden:hidden,eligibleTeamIds:room.roundFormat===SHOW_ROUND_FORMAT?room.eligibleTeams:undefined,finale:room.finale,finaleAt:room.finaleAt,finaleDeadline:room.finaleDeadline,rankings:room.finale==='ranked'?room.rankings:undefined,code:room.code,mode:room.mode??'recreation',title:room.title.replace(/브레인\s*서바이버|BRAIN SURVIVOR/g,'Brain Survivor'),status:room.status,serverNow:Date.now(),roundToken:room.roundToken,confirmedAt:room.gamePhase==='TEAM_CONFIRMED'?room.confirmedAt:undefined,confirmedGroups:room.gamePhase==='TEAM_CONFIRMED'?room.confirmedGroups:undefined,hostConnected:room.hostConnected??false,startedAt:room.startedAt,endsAt:room.endsAt,pausedRemaining:room.pausedRemaining??null,teamNames:room.teamNames,memberRoster:room.memberRoster,
      participants:room.participants.map(p=>({id:p.id,teamId:p.teamId,name:p.teamName,teamName:p.teamName,isHost:p.isHost,members:p.members,joinedAt:p.joinedAt,connected:p.connected,score:hidden?0:p.score})),
      gameId:room.gameId,gamePhase:room.gamePhase,roundIndex:room.roundIndex,roundCount:ROUND_COUNT,answerSeconds:ANSWER_SECONDS,introSeconds:briefingSeconds(room.roundIndex,isSixGamePlan(room.roundPlan)),game:challenge,
      correctSlot:['REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'].includes(room.gamePhase)&&room.gameId==='rice-thief'?c?.answer:undefined,
      gameAnswersCount:Object.keys(room.gameAnswers).length,answeredTeamIds:Object.keys(room.gameAnswers),
      gameResults:['REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'].includes(room.gamePhase)?room.participants.map(p=>({id:p.id,teamId:p.teamId,name:p.teamName,members:p.members,eligible:room.roundFormat===SHOW_ROUND_FORMAT?!!room.eligibleTeams?.includes(p.teamId):undefined,choice:room.gameAnswers[p.teamId]??null,correct:room.gameAnswers[p.teamId]===c?.answer})):undefined};
  }
  async fetch(request:Request):Promise<Response>{
    const path=new URL(request.url).pathname;
    if(path==='/ws'||request.method==='POST'&&['/create','/join','/leave','/admin-resume','/resume-player','/rejoin-code','/rejoin-check'].includes(path))return this.enqueueCommand(()=>this.applyFetch(request));
    return this.applyFetch(request);
  }
  private async applyFetch(request:Request):Promise<Response>{
    const url=new URL(request.url);
    if(url.pathname==='/turn'&&request.method==='POST'){
      const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/)?.[1]||'';
      const authorized=(room:RoomState|null)=>!!room&&room.status!=='ENDED'&&(!room.expiresAt||Date.now()<room.expiresAt)&&!!token&&(
        token===room.hostToken&&this.hasLiveHost()||room.participants.some(p=>!p.isHost&&p.token===token&&p.connected&&[...this.sockets].some(socket=>{try{return socket.readyState===WebSocket.OPEN&&socket.deserializeAttachment()?.role==='player'&&socket.deserializeAttachment()?.participantId===p.id;}catch{return false;}})));
      const room=await this.getState();
      if(!authorized(room))return json({error:'카메라 연결 권한이 없습니다.'},401);
      if(!this.env?.TURN_KEY_ID?.trim()||!this.env?.TURN_KEY_API_TOKEN?.trim()){const missing=await mintTurnDetailed(this.env?.TURN_KEY_ID,this.env?.TURN_KEY_API_TOKEN);return json({...missing,ttl:0});}
      // Cache by immutable room slot, not rotating session token. A participant
      // cannot obtain a new set of credentials by repeatedly leaving/rejoining.
      const slot=token===room!.hostToken?'host':'player:'+room!.participants.find(p=>p.token===token)!.teamName;
      let cached=this.turnCache.get(slot);
      if(!cached||cached.expires<=Date.now()+60000){
        const entry={expires:Date.now()+TURN_TTL_SECONDS*1000,request:mintTurnDetailed(this.env.TURN_KEY_ID,this.env.TURN_KEY_API_TOKEN)};
        this.turnCache.set(slot,entry);cached=entry;
        void entry.request.then(result=>{if(!result.iceServers.length)entry.expires=Date.now()+120000;});
      }
      const {iceServers,diagnostic}=await cached.request;
      if(!authorized(await this.getState()))return json({error:'카메라 연결 권한이 없습니다.'},401);
      return json({iceServers,diagnostic,ttl:iceServers.length?Math.max(0,Math.floor((cached.expires-Date.now())/1000)):0});
    }
    if((url.pathname==='/summary'||url.pathname==='/details')&&request.method==='GET'){
      const room=await this.getState();if(!room)return json({error:'게임방이 없습니다.'},404);
      if(url.pathname==='/details'&&room.status==='ENDED')return json({error:'종료된 게임방입니다.'},410);
      const state={...this.publicState(room,false),hostConnected:this.hasLiveHost(),game:null,gameResults:undefined,answeredTeamIds:undefined,roundToken:undefined};
      if(url.pathname==='/summary')return json({room:{...state,memberRoster:[],participants:state.participants.map(p=>({...p,members:[],score:0,joinedAt:0})),confirmedAt:undefined,confirmedGroups:undefined,correctSlot:undefined,gameId:null,gamePhase:'WAITING',roundIndex:0,gameAnswersCount:0,rankings:undefined,finale:undefined,finaleAt:undefined,finaleDeadline:undefined,scoredGames:undefined,eligibleTeamIds:undefined}});
      return json({room:{...state,rankings:undefined,eligibleTeamIds:undefined}});
    }
    if(url.pathname==='/create'&&request.method==='POST'){
      const body=await request.json<{code:string;title:string;individual?:boolean;teamNames?:string[];memberRoster?:string[];mode?:RoomMode;theme?:RoomTheme;hostTeam?:string;hostMembers?:string[];roundFormat?:typeof SHOW_ROUND_FORMAT;roundPlan?:RoundPlan}>();
      const room:RoomState={theme:roomTheme(body.theme),individual:body.individual===true,code:body.code,title:body.title,expiresAt:Date.now()+86400000,mode:body.mode==='game'?'game':'recreation',hostToken:crypto.randomUUID(),status:'LOBBY',hostConnected:false,startedAt:null,endsAt:null,participants:[],teamNames:body.teamNames?.length?body.teamNames:['A팀','B팀','C팀','D팀'],memberRoster:cleanNames(body.memberRoster),gameId:null,gamePhase:'WAITING',roundIndex:0,gameAnswers:{},scoredRounds:[],roundFormat:body.roundFormat===SHOW_ROUND_FORMAT?SHOW_ROUND_FORMAT:undefined,roundPlan:body.roundFormat===SHOW_ROUND_FORMAT&&isSixGamePlan(body.roundPlan)?body.roundPlan:undefined,roundGames:body.roundFormat===SHOW_ROUND_FORMAT&&body.roundPlan===RANDOM_GAME_PLAN?createRandomRoundGames(AVAILABLE_GAMES):undefined};
      if(room.mode==='game'){const members=cleanNames(body.hostMembers),teamName=body.hostTeam??'';if(!room.teamNames.includes(teamName)||!members.length||(room.memberRoster.length&&members.some(n=>!room.memberRoster.includes(n))))return json({error:'관리자 팀 정보가 올바르지 않습니다.'},400);room.participants.push({id:crypto.randomUUID(),teamId:crypto.randomUUID(),teamName,members,token:crypto.randomUUID(),isHost:true,joinedAt:Date.now(),connected:false,score:0});}
      await this.save(room);return json({code:room.code,title:room.title,hostToken:room.hostToken,teamNames:room.teamNames,mode:room.mode,theme:room.theme});
    }
    if(url.pathname==='/join'&&request.method==='POST'){
      const room=await this.getState();if(!room)return json({error:'게임방이 없습니다.'},404);if(room.status==='ENDED')return json({error:'종료된 게임방입니다.'},410);
      const body=await request.json<{teamName?:string;memberNames?:string[];resumeToken?:string;recoveryCode?:string}>();
      const teamName=(typeof body.teamName==='string'?body.teamName:'').trim().slice(0,20);const members=cleanNames(body.memberNames);
      if(room.individual&&!validSoloSeat(room.memberRoster,room.teamNames,teamName,members))return json({error:'본인 이름 한 명만 선택해주세요.'},400);
      if(!teamName||!members.length)return json({error:'팀과 팀원 이름을 선택해주세요.'},400);
      if(!room.teamNames.includes(teamName))return json({error:'사회자가 등록한 팀을 선택해주세요.'},400);
      if(room.memberRoster.length&&members.some(name=>!room.memberRoster.includes(name)))return json({error:'등록되지 않은 팀원 이름이 포함되어 있습니다.'},400);
      const existingTeam=room.participants.find(p=>p.teamName===teamName);
      if(existingTeam?.isHost)return json({error:'관리자가 참가하는 팀입니다.'},409);
      if(existingTeam){
        const sameMembers=existingTeam.members.length===members.length&&existingTeam.members.every(name=>members.includes(name));
        if(!sameMembers)return json({error:'해당 팀은 다른 팀원 구성으로 이미 입장했습니다.'},409);
        if(body.resumeToken!==existingTeam.token){
          if(!await this.validRecoveryCode(room,existingTeam,body.recoveryCode))return json({error:'기존 참가 인증이 없거나 재접속 코드가 올바르지 않습니다. 사회자에게 코드를 요청해주세요.'},403);
          existingTeam.token=crypto.randomUUID();
        }
        delete existingTeam.rejoin;
        // Only a valid seat credential or host-issued one-time code may
        // displace a previous socket. Keep identity, answer and score intact.
        this.retireParticipantSockets(existingTeam.id);
        existingTeam.connected=false;
        await this.save(room);this.broadcast(room);
        return json({participantId:existingTeam.id,teamId:existingTeam.teamId,token:existingTeam.token,room:this.publicState(room,false),resumed:true});
      }
      if(room.finale)return json({error:'최종 순위 발표가 시작되었습니다. 기존 참가팀만 재접속할 수 있습니다.'},409);
      const alreadyJoined=new Set(room.participants.flatMap(p=>p.members));
      if(members.some(name=>alreadyJoined.has(name)))return json({error:'이미 다른 팀으로 입장한 팀원이 포함되어 있습니다.'},409);
      if(room.participants.length>=room.teamNames.length)return json({error:'모든 팀이 입장했습니다.'},409);
      const departed=room.departedTeams&&Object.hasOwn(room.departedTeams,teamName)?room.departedTeams[teamName]:undefined;const same=!!departed&&departed.members.length===members.length&&departed.members.every(n=>members.includes(n));
      if(departed&&!same&&room.roundFormat===SHOW_ROUND_FORMAT)return json({error:'공통 라운드에서는 기존 팀원 구성으로 다시 참가해주세요.'},409);
      if(departed&&!same&&room.gamePhase==='ANSWERING')return json({error:'현재 답변이 끝난 뒤 팀 구성을 변경해주세요.'},409);
      const p:Participant={id:crypto.randomUUID(),teamId:same?departed!.teamId:crypto.randomUUID(),teamName,members,token:crypto.randomUUID(),joinedAt:Date.now(),connected:false,score:same?departed!.score:0};
      if(departed){delete room.departedTeams![teamName];if(!same)delete room.gameAnswers[departed.teamId];}
      room.participants.push(p);await this.save(room);this.broadcast(room);
      return json({participantId:p.id,teamId:p.teamId,token:p.token,room:this.publicState(room,false)});
    }
    if(url.pathname==='/resume-player'&&request.method==='POST'){
      const room=await this.getState();if(!room||room.status==='ENDED')return json({error:'종료된 게임방입니다.'},410);
      const token=request.headers.get('authorization')?.replace(/^Bearer\s+/,'')||'';
      const participant=room.participants.find(p=>!p.isHost&&p.token===token);
      if(!participant)return json({error:'참가 인증이 만료되었습니다.'},401);
      return json({token:participant.token,participantId:participant.id,teamId:participant.teamId,teamName:participant.teamName,members:participant.members,room:this.publicState(room,false)});
    }
    if(url.pathname==='/rejoin-check'&&request.method==='POST'){
      const room=await this.getState();if(!room||room.status==='ENDED'||room.expiresAt&&room.expiresAt<=Date.now())return json({error:'종료된 게임방입니다.'},410);
      const body=await request.json<{teamId?:string;recoveryCode?:string}>();const participant=room.participants.find(p=>!p.isHost&&p.teamId===body.teamId);
      if(!participant||!await this.validRecoveryCode(room,participant,body.recoveryCode))return json({error:'재접속 코드가 올바르지 않거나 만료되었습니다.'},403);
      return json({ok:true});
    }
    if(url.pathname==='/rejoin-code'&&request.method==='POST'){
      const room=await this.getState();if(!room||room.status==='ENDED'||room.expiresAt&&room.expiresAt<=Date.now())return json({error:'종료된 게임방입니다.'},410);
      if(request.headers.get('authorization')!==`Bearer ${room.hostToken}`)return json({error:'사회자 권한이 필요합니다.'},401);
      const body=await request.json<{teamId?:string}>();const participant=room.participants.find(p=>!p.isHost&&p.teamId===body.teamId);if(!participant)return json({error:'참가 팀을 찾을 수 없습니다.'},404);
      const code=randomCode(),expiresAt=Date.now()+120000;participant.rejoin={hash:await sha256(room.code+':'+participant.teamId+':'+code),expiresAt,attempts:0};await this.save(room);return json({code,expiresAt,teamName:participant.teamName});
    }
    if(url.pathname==='/leave'&&request.method==='POST'){
      const room=await this.getState();if(!room)return json({error:'게임방이 없습니다.'},404);if(room.status==='ENDED')return json({ok:true});
      const token=request.headers.get('authorization')?.replace(/^Bearer\s+/,'')||'';
      const participant=room.participants.find(p=>!p.isHost&&p.token===token);
      if(!participant)return json({error:'참가자 인증 정보가 올바르지 않습니다.'},401);
      room.departedTeams={...room.departedTeams,[participant.teamName]:{teamId:participant.teamId,members:participant.members,score:participant.score}};
      room.participants=room.participants.filter(p=>p.id!==participant.id);
      await this.save(room);
      for(const socket of [...this.sockets]){
        try{const attachment=socket.deserializeAttachment() as {participantId?:string}|null;if(attachment?.participantId===participant.id){this.sockets.delete(socket);socket.close(1000,'participant left room');}}catch{}
      }
      this.broadcast(room);
      return json({ok:true,teamName:participant.teamName});
    }
    if(url.pathname==='/ws'){
      if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected websocket',{status:426});
      const room=await this.getState();if(!room)return json({error:'게임방이 없습니다.'},404);
      if(room.status==='ENDED')return json({error:'종료된 게임방입니다.'},410);
      const token=url.searchParams.get('token');const role=token===room.hostToken?'host':room.participants.some(p=>!p.isHost&&p.token===token)?'player':null;
      if(!role)return json({error:'인증 정보가 올바르지 않습니다.'},401);
      if(role==='host'&&this.hasLiveHost())return json({error:'다른 사회자가 이미 접속 중입니다.'},409);
      if(role==='player'){
        const participant=room.participants.find(p=>!p.isHost&&p.token===token);
        if(participant)this.retireParticipantSockets(participant.id);
      }
      const pair=new WebSocketPair();const client=pair[0],server=pair[1];server.accept();this.sockets.add(server);
      server.serializeAttachment({role,participantId:room.participants.find(p=>role==='host'?p.isHost:!p.isHost&&p.token===token)?.id||null});
      server.addEventListener('message',async event=>{try{const now=Date.now();let quota=this.socketQuota.get(server);if(!quota||now-quota.started>=10000){quota={started:now,count:0};this.socketQuota.set(server,quota);}if(++quota.count>180){server.close(1008,'message rate exceeded');return;}if(typeof event.data!=='string'||event.data.length>100000){server.close(1009,'message too large');return;}const data=JSON.parse(event.data);if(!data||typeof data.type!=='string')return;await this.handleMessage(server,role,data);}catch{try{server.send(JSON.stringify({type:'ERROR',message:'요청을 처리하지 못했습니다.'}));}catch{}}});
      server.addEventListener('close',()=>{this.sockets.delete(server);if(role==='player')void this.enqueueCommand(()=>this.setConnected(server,false));else void this.enqueueCommand(()=>this.setHostConnected(false));});
      server.addEventListener('error',()=>{this.sockets.delete(server);if(role==='player')void this.enqueueCommand(()=>this.setConnected(server,false));else void this.enqueueCommand(()=>this.setHostConnected(false));});
      if(role==='player')await this.setConnected(server,true);else await this.setHostConnected(true);const latest=await this.getState();if(latest)server.send(JSON.stringify({type:'STATE',room:this.publicState(latest,role==='host')}));
      return new Response(null,{status:101,webSocket:client});
    }
    if(url.pathname==='/admin-resume'&&request.method==='POST'){
      const room=await this.getState();if(!room||room.status==='ENDED')return json({error:'종료된 게임방입니다.'},404);
      if(this.hasLiveHost())return json({error:'다른 기기에서 사회자가 진행 중입니다.'},409);
      return json({code:room.code,hostToken:room.hostToken,theme:room.theme,mode:room.mode??'recreation'});
    }
    if(url.pathname==='/admin-end'&&request.method==='POST'){
      await this.enqueueCommand(()=>this.endRoom());return json({ok:true});
    }
    if(url.pathname==='/end'&&request.method==='POST'){
      const room=await this.getState();if(!room)return json({error:'게임방이 없습니다.'},404);
      if(request.headers.get('authorization')!==`Bearer ${room.hostToken}`)return json({error:'권한이 없습니다.'},401);
      await this.enqueueCommand(()=>this.endRoom());return json({ok:true});
    }
    return json({error:'Not found'},404);
  }
  async alarm(){return this.enqueueCommand(()=>this.applyAlarm());}
  private async applyAlarm(){
    const room=await this.getState();if(!room||room.status==='ENDED')return;if(room.expiresAt&&Date.now()>=room.expiresAt){await this.endRoom();return;}if(room.finale==='drum'){if(Date.now()>=(room.finaleDeadline??Infinity)){room.finale='ranked';await this.save(room);this.broadcast(room);}else await this.save(room);return;}if(room.status!=='PLAYING'||!room.endsAt||Date.now()<room.endsAt){if(room.expiresAt)await this.save(room);return;}
    if(room.gamePhase==='INTRO'&&room.gameId){room.gamePhase='MEMORIZE';room.endsAt=Date.now()+getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion).seconds*1000;await this.state.storage.setAlarm(room.endsAt);await this.save(room);this.broadcast(room);return;}
    if(room.gamePhase==='MEMORIZE'){
      room.gamePhase='ANSWERING';room.endsAt=Date.now()+ANSWER_SECONDS*1000;await this.state.storage.setAlarm(room.endsAt);
      await this.save(room);this.broadcast(room);return;
    }
    if(room.gamePhase==='ANSWERING'){this.reveal(room);await this.save(room);this.broadcast(room);}
  }
  private reveal(room:RoomState){
    room.gamePhase='REVEALED';room.endsAt=null;
    const c=room.gameId?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion):null;
    const key=`${room.gameId}:${room.roundIndex}`;
    if(c&&!room.scoredRounds?.includes(key)){
      const show=room.roundFormat===SHOW_ROUND_FORMAT;
      for(const p of [...room.participants,...Object.values(room.departedTeams??{})]){
        const answered=Object.hasOwn(room.gameAnswers,p.teamId),correct=room.gameAnswers[p.teamId]===c.answer;
        if(show){if(answered||room.eligibleTeams?.includes(p.teamId))p.score+=scoreDelta(room.roundIndex,correct);}
        else if(correct)p.score+=ROUND_POINTS;
      }
      room.scoredRounds=[...(room.scoredRounds??[]),key];
    }
  }
  private async endRoom(){const room=await this.getState();if(!room||room.status==='ENDED')return;room.status='ENDED';room.endsAt=null;room.pausedRemaining=null;room.hostDisconnectedPause=false;room.hostConnected=false;room.participants.forEach(p=>p.connected=false);this.cameraFrameAt=new WeakMap<WebSocket,number>();await this.state.storage.deleteAlarm();await this.save(room);this.broadcast(room);for(const socket of this.sockets){try{socket.close(4001,'room ended');}catch{}}this.sockets.clear();this.turnCache.clear();}
  private async setHostConnected(connected:boolean){
    const room=await this.getState();if(!room||room.status==='ENDED')return;
    if(!connected&&[...this.sockets].some(s=>{try{return s.readyState===WebSocket.OPEN&&(s.deserializeAttachment() as any)?.role==='host';}catch{return false;}}))return;
    room.hostConnected=connected;const hostTeam=room.participants.find(p=>p.isHost);if(hostTeam)hostTeam.connected=connected;
    if(!connected&&room.status==='PLAYING'&&room.endsAt!==null){
      room.pausedRemaining=room.endsAt?Math.max(0,room.endsAt-Date.now()):null;room.endsAt=null;room.status='PAUSED';room.hostDisconnectedPause=true;await this.state.storage.deleteAlarm();
    }else if(connected&&room.hostDisconnectedPause){
      room.status='PLAYING';if(room.pausedRemaining!==null&&room.pausedRemaining!==undefined){room.endsAt=Date.now()+(room.gamePhase==='MEMORIZE'&&room.gameId&&['ringtone','xylophone','fart-count'].includes(room.gameId)?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion).seconds*1000:room.pausedRemaining);await this.state.storage.setAlarm(room.endsAt);}room.pausedRemaining=null;room.hostDisconnectedPause=false;
    }
    await this.save(room);this.broadcast(room);
  }
  private async validRecoveryCode(room:RoomState,p:Participant,code:unknown){
    const grant=p.rejoin;if(!grant||grant.expiresAt<=Date.now()||grant.attempts>=5||typeof code!=='string'||!/^\d{6}$/.test(code))return false;
    if(await sha256(room.code+':'+p.teamId+':'+code)===grant.hash)return true;
    grant.attempts++;if(grant.attempts>=5)delete p.rejoin;await this.save(room);return false;
  }
  private retireParticipantSockets(id:string){for(const socket of [...this.sockets]){try{if(socket.deserializeAttachment()?.participantId===id){this.revokedSockets.add(socket);this.sockets.delete(socket);socket.close(4002,'team reconnected');}}catch{}}}
  private async setConnected(socket:WebSocket,connected:boolean){
    if(connected&&this.revokedSockets.has(socket))return;
    const a=socket.deserializeAttachment() as {participantId?:string}|null;if(!a?.participantId)return;
    const room=await this.getState();if(!room||room.status==='ENDED')return;const p=room.participants.find(x=>x.id===a.participantId);if(!p)return;
    const anotherLiveSocket=[...this.sockets].some(other=>other!==socket&&other.readyState===WebSocket.OPEN&&(()=>{try{return (other.deserializeAttachment() as any)?.participantId===a.participantId;}catch{return false;}})());
    p.connected=connected||anotherLiveSocket;await this.save(room);this.broadcast(room);
  }
  private async handleMessage(socket:WebSocket,role:string,data:any){
    if(typeof data?.type==='string'&&(data.type.startsWith('GAME_')||data.type==='SELECT_GAME'))return this.enqueueCommand(()=>this.applyMessage(socket,role,data));
    return this.applyMessage(socket,role,data);
  }
  private async applyMessage(socket:WebSocket,role:string,data:any){
    if(this.revokedSockets.has(socket))return;
    const room=await this.getState();if(!room)return;
    if(data.type==='PING'){socket.send(JSON.stringify({type:'PONG',at:Date.now(),nonce:Number.isSafeInteger(data.nonce)?data.nonce:undefined}));return;}
    if(data.type==='CAMERA_FRAME'){
      if((role!=='player'&&!(role==='host'&&room.mode==='game'))||room.status==='ENDED'||(!room.finale&&!['TEAM_REVEAL','TEAM_CONFIRMED'].includes(room.gamePhase))||!room.hostConnected)return;
      const a=socket.deserializeAttachment() as {participantId?:string}|null;
      if(!a?.participantId||!room.participants.some(p=>p.id===a.participantId&&(role==='host'?p.isHost:!p.isHost)))return;
      const frame=data.frame;if(typeof frame!=='string'||frame.length>85000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(frame))return;
      const now=Date.now();if(now-(this.cameraFrameAt.get(socket)||0)<(room.mode==='game'?500:300))return;this.cameraFrameAt.set(socket,now);
      const host=[...this.sockets].find(s=>{try{return (s.deserializeAttachment() as any)?.role==='host'&&s.readyState===WebSocket.OPEN;}catch{return false;}});
      const payload=JSON.stringify({type:'CAMERA_FRAME',fromId:a.participantId,frame,roundToken:room.roundToken});if(room.mode==='game'){for(const peer of this.sockets){if(peer!==socket&&peer.readyState===WebSocket.OPEN&&((peer as WebSocket & {bufferedAmount?:number}).bufferedAmount??0)<180000){try{peer.send(payload);}catch{}}}}else if(host&&((host as WebSocket & {bufferedAmount?:number}).bufferedAmount??0)<180000)host.send(payload);return;
    }
    if(data.type==='SIGNAL'){
      if(room.status==='ENDED'||!data.signal||typeof data.signal!=='object')return;
      const a=socket.deserializeAttachment() as {participantId?:string}|null;
      if(role==='player'){
        const host=[...this.sockets].find(s=>{try{return (s.deserializeAttachment() as any)?.role==='host'&&s.readyState===WebSocket.OPEN;}catch{return false;}});
        if(host)host.send(JSON.stringify({type:'SIGNAL',fromId:a?.participantId,signal:data.signal}));
      }else if(role==='host'&&typeof data.targetId==='string'){
        const target=[...this.sockets].find(s=>{try{return (s.deserializeAttachment() as any)?.participantId===data.targetId&&s.readyState===WebSocket.OPEN;}catch{return false;}});
        if(target)target.send(JSON.stringify({type:'SIGNAL',signal:data.signal}));
      }
      return;
    }
    if(role==='host'&&data.type!=='GAME_ANSWER'){
      if(room.status==='ENDED'){socket.send(JSON.stringify({type:'ERROR',message:'종료된 게임방입니다. 새 게임방을 만들어주세요.'}));return;}
      const show=room.roundFormat===SHOW_ROUND_FORMAT;
      if(room.finale&&data.type!=='GAME_RANK_REVEAL')return;
      if(data.type==='GAME_SET_ROUND'){
        if(!show||room.status!=='LOBBY'||room.gamePhase!=='WAITING'||room.gameId||!canSetRound(room.roundIndex,data.roundIndex))return;
        if(room.roundIndex===data.roundIndex||isSixGamePlan(room.roundPlan)&&!planCanAdvance(room.roundIndex,data.roundIndex,room.scoredRounds,assignedRoundGames(room.roundPlan,room.roundGames)))return;room.roundIndex=data.roundIndex;room.roundToken=crypto.randomUUID();
      }else if(data.type==='GAME_COMPLETE'){
        if(!show||room.finale||room.status!=='LOBBY'||room.gameId||room.gamePhase!=='WAITING'||isSixGamePlan(room.roundPlan)&&!planCanFinish(room.roundIndex,room.scoredRounds,assignedRoundGames(room.roundPlan,room.roundGames)))return;
        const archived=Object.entries(room.departedTeams??{}).map(([teamName,p])=>({teamName,teamId:p.teamId,score:p.score}));
        const active=room.participants.map(p=>({teamName:p.teamName,teamId:p.teamId,score:p.score}));
        room.rankings=rankTeams([...active,...archived.filter(p=>!active.some(a=>a.teamName===p.teamName))]);room.finale='camera';room.roundToken=crypto.randomUUID();
      }else if(data.type==='GAME_RANK_REVEAL'){
        if(!show||room.finale!=='camera')return;room.finale='drum';room.finaleAt=Date.now();room.finaleDeadline=room.finaleAt+FINAL_DRUM_MS;
      }else if(data.type==='SELECT_GAME'){
        if(!GAME_IDS.includes(data.gameId)||isSixGamePlan(room.roundPlan)&&!planAllowsGame(room.roundIndex,data.gameId,assignedRoundGames(room.roundPlan,room.roundGames))||room.gameId!==null||room.status!=='LOBBY'||show&&room.scoredRounds?.includes(data.gameId+':'+room.roundIndex))return;
        room.gameId=data.gameId;room.eligibleTeams=undefined;if(!show)room.scoredRounds=[];room.roundToken=crypto.randomUUID();// Pin question generation on selection, including through pause, reconnect and reveal.
      room.questionVersion=room.roundPlan===RANDOM_GAME_PLAN?2:undefined;
      const draw=crypto.getRandomValues(new Uint32Array(1))[0];
      room.gameSeed=room.questionVersion===2&&room.gameId?familyQuestionSeed(room.gameId,room.roundIndex,draw):draw;
      room.gamePhase='WAITING';if(!show)room.roundIndex=0;room.gameAnswers={};room.status='LOBBY';room.endsAt=null;room.pausedRemaining=null;room.hostDisconnectedPause=false;await this.state.storage.deleteAlarm();
      }else if(data.type==='GAME_START'){
        if(!room.gameId||room.gamePhase!=='WAITING'||room.status!=='LOBBY')return;room.status='PLAYING';room.gamePhase='INTRO';room.gameAnswers={};room.eligibleTeams=room.participants.map(p=>p.teamId);room.endsAt=Date.now()+briefingSeconds(room.roundIndex,isSixGamePlan(room.roundPlan))*1000;await this.state.storage.setAlarm(room.endsAt);
      }else if(data.type==='GAME_AUDIO_RESTART'){
        if(room.status!=='PLAYING'||room.gamePhase!=='MEMORIZE'||!room.gameId||!['ringtone','xylophone','fart-count'].includes(room.gameId))return;
        room.endsAt=Date.now()+getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion).seconds*1000;await this.state.storage.setAlarm(room.endsAt);
      }else if(data.type==='GAME_SHUFFLE'||data.type==='GAME_REVEAL'){
        return;
      }else if(data.type==='GAME_TEAMS_REVEAL'){
        if(room.gamePhase!=='REVEALED')return;room.gamePhase='TEAM_REVEAL';
      }else if(data.type==='GAME_TEAMS_CONFIRM'){
        if(room.gamePhase!=='TEAM_REVEAL')return;room.gamePhase='TEAM_CONFIRMED';room.confirmedAt=Date.now();const confirmedAnswer=room.gameId?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion).answer:undefined;room.confirmedGroups={wrong:room.participants.some(p=>(!show||room.eligibleTeams?.includes(p.teamId))&&room.gameAnswers[p.teamId]!==confirmedAnswer),correct:room.participants.some(p=>confirmedAnswer!==undefined&&room.gameAnswers[p.teamId]===confirmedAnswer)};
      }else if(data.type==='GAME_NEXT'){
        if(show||room.gamePhase!=='TEAM_CONFIRMED'||room.roundIndex>=ROUND_COUNT-1)return;room.roundIndex++;room.roundToken=crypto.randomUUID();room.status='LOBBY';room.gamePhase='WAITING';room.gameAnswers={};room.endsAt=null;await this.state.storage.deleteAlarm();
      }else if(data.type==='GAME_RESET'){
        room.status='LOBBY';room.gameId=null;room.gamePhase='WAITING';room.roundIndex=0;room.gameAnswers={};room.endsAt=null;room.scoredRounds=[];room.pausedRemaining=null;room.hostDisconnectedPause=false;room.participants.forEach(p=>p.score=0);for(const p of Object.values(room.departedTeams??{}))p.score=0;await this.state.storage.deleteAlarm();
      }else if(data.type==='GAME_END'){
        // End only the mini-game. Keep the room, participants and earned points.
        room.status='LOBBY';room.gameId=null;room.gamePhase='WAITING';if(!show)room.roundIndex=0;room.gameAnswers={};room.endsAt=null;room.pausedRemaining=null;room.hostDisconnectedPause=false;await this.state.storage.deleteAlarm();
      }else if(data.type==='GAME_PAUSE'){
        if(room.status!=='PLAYING'||!room.endsAt)return;room.status='PAUSED';room.pausedRemaining=room.endsAt?Math.max(0,room.endsAt-Date.now()):null;room.endsAt=null;await this.state.storage.deleteAlarm();
      }else if(data.type==='GAME_RESUME'){
        if(room.status!=='PAUSED')return;room.status='PLAYING';if(room.pausedRemaining!==null&&room.pausedRemaining!==undefined){room.endsAt=Date.now()+(room.gamePhase==='MEMORIZE'&&room.gameId&&['ringtone','xylophone','fart-count'].includes(room.gameId)?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion).seconds*1000:room.pausedRemaining);await this.state.storage.setAlarm(room.endsAt);}room.pausedRemaining=null;room.hostDisconnectedPause=false;
      }else return;
      await this.save(room);this.broadcast(room);return;
    }
    if((role==='player'||role==='host'&&room.mode==='game')&&data.type==='GAME_ANSWER'){
      const rejectAnswer=(message:string)=>socket.send(JSON.stringify({type:'ERROR',message,command:'GAME_ANSWER'}));
      if(room.status!=='PLAYING'||room.gamePhase!=='ANSWERING'||Date.now()>=(room.endsAt||0)){rejectAnswer('답변 시간이 끝났거나 일시정지되었습니다.');return;}
      if((room.roundToken!==undefined&&data.roundToken!==room.roundToken)||(data.gameId!==undefined&&data.gameId!==room.gameId)||(data.roundIndex!==undefined&&data.roundIndex!==room.roundIndex)){rejectAnswer('이전 라운드 답변입니다. 현재 문제를 확인해주세요.');return;}
      const a=socket.deserializeAttachment() as {participantId?:string}|null;const p=room.participants.find(x=>x.id===a?.participantId&&(role==='host'?x.isHost:!x.isHost));
      const c=room.gameId?getChallenge(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion):null;
      if(!p||!c){rejectAnswer('유효한 답변을 선택해주세요.');return;}
      if(room.roundFormat===SHOW_ROUND_FORMAT&&!room.eligibleTeams?.includes(p.teamId)){rejectAnswer('다음 문제부터 참가할 수 있습니다.');return;}
      if(room.gameAnswers[p.teamId]!==undefined){socket.send(JSON.stringify({type:'STATE',room:this.publicState(room,role==='host')}));return;}
      let choice=data.choice;
      const design=getDesignedRound(room.gameId,room.roundIndex,room.gameSeed,room.questionVersion),spec=directAnswer(room.gameId,design);
      if(spec&&design){const input=data.sequence;if(typeof input!=='string'||!/^\d+$/.test(input)||input.length>spec.length||(!spec.numeric&&input.length!==spec.length)||(spec.unique&&new Set(input).size!==input.length)||[...input].some(n=>Number(n)<spec.min||Number(n)>spec.max)){rejectAnswer('입력한 답변을 확인해주세요.');return;}const expected=spec.numeric?String(parseInt(design.solution,10)):design.solution.replaceAll('-','');choice=(spec.numeric?String(Number(input)):input)===expected?c.answer:-1;}
      else if(!Number.isInteger(choice)||choice<0||choice>=c.options.length){rejectAnswer('유효한 답변을 선택해주세요.');return;}
      room.gameAnswers[p.teamId]=choice;
      const entered=room.roundFormat===SHOW_ROUND_FORMAT?(room.eligibleTeams??[]):room.participants.filter(p=>room.teamNames.includes(p.teamName)).map(p=>p.teamId);
      if(entered.length>0&&entered.every(id=>room.gameAnswers[id]!==undefined)){this.reveal(room);await this.state.storage.deleteAlarm();}
      await this.save(room);this.broadcast(room);
    }
  }
}

