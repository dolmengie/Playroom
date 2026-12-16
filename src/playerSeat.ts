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
