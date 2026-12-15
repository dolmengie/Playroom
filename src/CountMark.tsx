// Check marks remain attached to their original target. The active check has a
// gold ring; prior checks stay green. The numeric total is shown separately.
export function CountMark({x,y,value,active=false,r=11,outline=false}:{x:number;y:number;value:number;active?:boolean;r?:number;outline?:boolean}){
 const tick=`M${-r*.49} ${r*.02} L${-r*.12} ${r*.39} L${r*.55} ${-r*.37}`;
 return <g transform={`translate(${x} ${y})`} data-count-mark={value} data-count-current={active} aria-label={value+'번째 확인'} pointerEvents="none">
  {active&&<circle r={r+2} fill="none" stroke="#ffdf70" strokeWidth="3"/>}
  <circle r={r} fill={outline?'#f7fff016':'#17694d'} stroke={outline?'#17694d':'#fff'} strokeWidth={outline?2.4:1.5}/>
  {outline&&<path d={tick} fill="none" stroke="#17694d" strokeWidth={r*.44} strokeLinecap="round" strokeLinejoin="round"/>}
  <path data-count-tick="" d={tick} fill="none" stroke="#fff" strokeWidth={r*.25} strokeLinecap="round" strokeLinejoin="round"/>
 </g>;
}
