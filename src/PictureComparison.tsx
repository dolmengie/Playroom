import {useId} from 'react';
import {QuizObject} from './QuizObject';
import {CountMark} from './CountMark';
import type {CountProofFrame} from './countProof';
// A single continuous scene per picture. Corresponding objects retain identical
// positions and sizes in both pictures; no tile/card borders or misleading clues.
export function PictureComparison({left,right,reveal=false,proof}:{left:string[];right:string[];reveal?:boolean;proof?:CountProofFrame}){
 const uid=useId().replace(/:/g,'_');
 const cols=left.length<=6?3:4,rows=Math.ceil(left.length/cols),w=400,h=285,dx=330/cols,dy=190/rows;
 const picture=(items:string[],index:number)=><figure className="comparison-picture" data-picture={index+1} key={index}><figcaption>그림 {index+1}</figcaption><svg viewBox="0 0 400 285" role="img" aria-label={'과일 가게 그림 '+(index+1)}><defs><linearGradient id={uid+'wall'+index} x2="0" y2="1"><stop stopColor="#fff5d8"/><stop offset="1" stopColor="#d7c1a4"/></linearGradient><linearGradient id={uid+'wood'+index} x2="0" y2="1"><stop stopColor="#b98049"/><stop offset="1" stopColor="#78472d"/></linearGradient></defs><rect width={w} height={h} fill={'url(#'+uid+'wall'+index+')'}/><path d="M0 0H400V40H0Z" fill="#513c32"/>
 {Array.from({length:16},(_,i)=><g key={i} transform={'translate('+i*25+' 0)'}>
  <path d="M0 0H25V23Q12.5 43 0 23Z" fill={i%2?'#ffe9b6':'#ce4d42'}/>
  <path d="M0 20Q12.5 28 25 20" fill="none" stroke="#fff7d8" opacity=".46" strokeWidth="2"/>
 </g>)}
 <path d="M0 37H400" stroke="#f0ca8b" strokeWidth="4"/><rect x="20" y="45" width="360" height="225" rx="6" fill="#f6e8c6" stroke="#9e754b" strokeWidth="4"/><rect x="27" y="51" width="346" height="212" rx="3" fill="#f3d29b"/><path d="M27 51h346v12H27Z" fill="#b87e49" opacity=".35"/>{Array.from({length:rows},(_,r)=><g key={r}><rect x="28" y={58+(r+1)*dy-3} width="344" height="8" rx="2" fill={'url(#'+uid+'wood'+index+')'}/><path d={'M30 '+(58+(r+1)*dy-3)+'H370'} stroke="#f5d1a0" strokeWidth="1.5"/></g>)}{items.map((value,i)=>{const cx=35+dx*(i%cols+.5),cy=57+dy*(Math.floor(i/cols)+.5),size=Math.min(dx*.91,dy*.93);return <g key={i} data-picture-object={i}><ellipse cx={cx} cy={cy+size*.375} rx={size*.4} ry={size*.07} fill="#69371d" opacity=".22"/><svg x={cx-size/2} y={cy-size/2} width={size} height={size} viewBox="0 0 100 100"><QuizObject value={value}/></svg>{reveal&&left[i]!==right[i]&&(!proof||proof.marks.has(i))&&<><ellipse cx={cx} cy={cy} rx={size*.49} ry={size*.46} stroke={proof?.current===i?"#e4a122":"#17694d"} strokeWidth="3" fill="none"/>{proof&&<CountMark x={cx+size*.36} y={cy-size*.36} value={proof.marks.get(i)!} active={!proof.complete&&proof.current===i} r={12}/>}</>}</g>;})}<path d="M0 275H400" stroke="#79512d" strokeWidth="6"/></svg></figure>;
 return <div className="gs-comparison picture-comparison">{picture(left,0)}{picture(right,1)}</div>;
}
