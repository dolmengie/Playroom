// Numbered check mark is readable without relying on color. Current target is
// outlined more strongly; completed markers persist until leaving the reveal.
export function CountMark({x,y,value,active=false,r=11}:{x:number;y:number;value:number;active?:boolean;r?:number}){
 return <g transform={`translate(${x} ${y})`} data-count-mark={value} data-count-current={active} aria-label={value+'번째 확인'} pointerEvents="none">
  {active&&<circle r={r+3} fill="#ffdf70" stroke="#fff" strokeWidth="1.5"/>}
  <circle r={r} fill="#17694d" stroke="#fff" strokeWidth="1.5"/>
  <text y=".5" dominantBaseline="central" textAnchor="middle" fontSize={r*1.13} fontWeight="900" fill="#fff">{value}</text>
 </g>;
}
