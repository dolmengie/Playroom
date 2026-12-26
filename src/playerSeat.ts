// Only non-secret room/team metadata is kept across browser windows. The
// persistent authentication credential is an HttpOnly cookie issued by the worker.
export type PlayerSeat={code:string;teamId:string;teamName:string;expiresAt:number};
export const playerSeatKey='brain-player-seat-v2';
export const parseSeat=(raw:string|null,now=Date.now()):PlayerSeat|null=>{
 try{const seat=JSON.parse(raw||'null');return seat&&/^\d{6}$/.test(seat.code)&&typeof seat.teamId==='string'&&typeof seat.teamName==='string'&&Number.isFinite(seat.expiresAt)&&seat.expiresAt>now?{code:seat.code,teamId:seat.teamId,teamName:seat.teamName,expiresAt:seat.expiresAt}:null;}catch{return null;}
};
export function rememberSeat(storage:Pick<Storage,'setItem'|'removeItem'>,seat:PlayerSeat|null){
 try{if(seat)storage.setItem(playerSeatKey,JSON.stringify({code:seat.code,teamId:seat.teamId,teamName:seat.teamName,expiresAt:seat.expiresAt}));else storage.removeItem(playerSeatKey);}catch{/* WebViews may disable storage; host recovery remains available. */}
}
export function browserCameraKind(ua:string){return /KAKAOTALK/i.test(ua)?'kakao':/SamsungBrowser/i.test(ua)?'samsung':'other';}

// Host marker contains no credential and is scoped to the current browser tab.
export const hostRoomKey='brain-host-room-v1';
type HostRoom={code:string;expiresAt:number};
export type StartupResume=({role:'player'}&PlayerSeat)|({role:'host'}&HostRoom);
export function parseHostRoom(raw:string|null,now=Date.now()):HostRoom|null{
 try{const x=JSON.parse(raw||'null');return x&&/^\d{6}$/.test(x.code)&&Number.isFinite(x.expiresAt)&&x.expiresAt>now?{code:x.code,expiresAt:x.expiresAt}:null;}catch{return null;}
}
export function rememberHostRoom(storage:Pick<Storage,'setItem'|'removeItem'>,room:HostRoom|null){
 try{if(room)storage.setItem(hostRoomKey,JSON.stringify({code:room.code,expiresAt:room.expiresAt}));else storage.removeItem(hostRoomKey);}catch{/* Reload still permits normal host sign-in and room selection. */}
}
// Navigation only: never authenticate a participant, open a camera, or claim a seat.
export function startupDestination(candidate:StartupResume|null,rooms:unknown,now=Date.now()):'welcome'|'home'{
 if(!candidate||candidate.expiresAt<=now||!Array.isArray(rooms))return 'welcome';
 const room=rooms.find(r=>r?.code===candidate.code&&['LOBBY','PLAYING','PAUSED'].includes(r.status));
 if(!room)return 'welcome';
 if(candidate.role==='host')return 'home';
 return Array.isArray(room.participants)&&room.participants.some((p:unknown)=>{const team=p as {teamId?:unknown;isHost?:unknown}|null;return team?.teamId===candidate.teamId&&!team.isHost;})?'home':'welcome';
}
