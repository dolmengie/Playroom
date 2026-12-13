// Shared show clock: arms and game props rise, orbit and settle together.
const smooth=(x:number)=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n);};
export const PRELUDE_SECONDS=3,PRELUDE_MS=PRELUDE_SECONDS*1000,OPENING_MS=10800+PRELUDE_MS;
export const ORBIT_START=4.15,ORBIT_FULL=4.48,ORBIT_RELEASE=6.15,ORBIT_END=6.50;
export function orbitCue(t:number){const lift=smooth((t-ORBIT_START)/(ORBIT_FULL-ORBIT_START))*(1-smooth((t-ORBIT_RELEASE)/(ORBIT_END-ORBIT_RELEASE)));return {lift,angle:(t-ORBIT_START)*1.75,sweep:Math.sin((t-ORBIT_START)*3.5)};}
export function openingClock(el:HTMLElement){const start=Number(el.dataset.introStart);return Number.isFinite(start)&&start>0?start:performance.now();}
