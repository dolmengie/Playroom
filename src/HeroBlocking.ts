// All screen-space blocking is derived from one 24-second soundtrack clock.
// Anchor the shoes in wide shots and the face in portrait shots; interpolate the camera,
// rather than jumping the actor between unrelated positions.
export type Shot='arrival'|'portrait'|'summon'|'orbit'|'impact'|'title';
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const shotAt=(t:number):Shot=>t<4?'arrival':t<7?'portrait':t<12?'summon':t<16.5?'orbit':t<20.2?'impact':'title';
type Key=[number,number,number,number,number,number,number];
// t, horizontal anchor, actor height / short side, head center / viewport H, arena zoom, horizontal parallax / short side, roll.
const keys:Key[]=[
 [0,.45,.30,.63,1.02,.025,0],[1.2,.46,.43,.57,1.08,.018,0],
 [2.8,.50,.74,.43,1.21,0,0],[3.8,.50,.80,.40,1.26,0,0],
 [4.65,.50,1.72,.40,1.64,-.035,-2],[6.1,.50,1.78,.40,1.69,-.025,-2],
 [7.45,.50,.84,.35,1.18,0,0],[9.5,.50,.84,.35,1.18,0,0],
 [11.8,.50,.84,.35,1.19,0,0],[13.25,.47,.86,.35,1.25,.075,2.5],
 [14.6,.50,.87,.35,1.26,0,0],[16.4,.53,.84,.35,1.22,-.075,-2.5],
 [17.55,.50,.90,.35,1.28,0,0],[19.4,.50,.79,.36,1.12,0,0],
 [20.2,.50,.76,.36,1.10,0,0],[24,.50,.76,.36,1.10,0,0]];
export function cameraAt(t:number,W:number,H:number){
 const U=Math.min(W,H),idx=keys.findIndex(k=>k[0]>=t),b=keys[idx<0?keys.length-1:idx],a=keys[Math.max(0,(idx<0?keys.length-1:idx)-1)];
 const q=ease((t-a[0])/Math.max(.001,b[0]-a[0]));
 const get=(i:1|2|3|4|5|6)=>mix(a[i],b[i],q);
 // The face is at about 35% of the character SVG. Keep its screen center stable through the push-in.
 const height=get(2)*U,x=get(1)*W,headY=get(3)*H,centerY=headY+.15*height;
 return {x,headY,centerY,height,bg:get(4),pan:get(5)*U,roll:get(6),footY:headY+.55*height};
}
export function conductorAt(t:number){
 const lift=ease((t-6.4)/1.2)*(1-ease((t-19.3)/.9));
 const walk=1-ease((t-2.55)/.75);
 const sweep=Math.sin((t-11.7)*2.2)*ease((t-11.7)/1.2)*(1-ease((t-17)/1.1));
 return {lift,walk,sweep};
}
export function propAt(t:number,i:number,W:number,H:number){
 const U=Math.min(W,H),wide=W/H>1.2,c=cameraAt(t,W,H);
 const born=ease((t-7.6-i*.54)/.8),orbit=ease((t-10.7)/1.8),flight=ease((t-17.5-i*.13)/2.45);
 // During summoning, the props occupy two clear columns, leaving the host's face and gesture readable.
 const side=i%2===0?-1:1,row=Math.floor(i/2),radius=wide?Math.min(W*.36,U*1.02):W*.36;
 const slotX=W*.5+side*radius,slotY=H*(.31+row*.20);
 const theta=i*Math.PI/3+(t-11.8)*.95+(t>=16.5?Math.pow(t-16.5,2)*.16:0);
 const z=Math.sin(theta);
 const orbitX=c.x+Math.cos(theta)*radius,orbitY=H*.58+z*Math.min(H*.18,U*.24);
 const x0=mix(slotX,orbitX,orbit),y0=mix(slotY,orbitY,orbit);
 // Converge below the face, then lift the energy up to the title on the musical accent.
 const x=mix(x0,W*.5,flight),y=mix(y0,H*.61,flight);
 const size=U*(wide?.23:.22)*(.92+.18*z*orbit)*born*(1+.22*Math.sin(flight*Math.PI))*(1-.80*ease((flight-.58)/.42));
 return {x,y,size,born,flight,z,opacity:born*(1-ease((flight-.78)/.22)),roll:Math.cos(theta)*14*orbit};
}
