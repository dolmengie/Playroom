import {useId,type CSSProperties} from 'react';
const SIZE=600;
const PHOTOS=[
 {src:'/images/puzzle/red-panda.webp',alt:'나무 위의 레서판다'},
 {src:'/images/puzzle/tiger.webp',alt:'나무 위의 호랑이'},
 {src:'/images/puzzle/canal.webp',alt:'운하와 다채로운 건물'}
] as const;
const EXAMPLE={src:'/images/puzzle/snowglobe.webp',alt:'크리스마스 스노우볼'};

export function PicturePuzzle({pieces,round,'data-reveal':reveal,example=false,assemblyProgress=1}:{pieces:number[];round:number;'data-reveal':boolean;example?:boolean;assemblyProgress?:number}){
 const clipPrefix='puzzle-'+useId().replace(/[^a-zA-Z0-9_-]/g,'_');
 const photo=example?EXAMPLE:PHOTOS[round]??PHOTOS[0];
 const count=pieces.length;
 if(![4,5,6].includes(count)||new Set(pieces).size!==count||pieces.some(i=>!Number.isInteger(i)||i<0||i>=count))return null;
 const height=SIZE/count;
 const order=Array.from({length:count},(_,i)=>pieces.indexOf(i)+1);
 const progress=Number.isFinite(assemblyProgress)?Math.max(0,Math.min(assemblyProgress,1)):1;
 const reduced=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const assembling=reveal&&progress<1&&!reduced;
 if(assembling){
  const rows=Math.ceil(count/2),initialScale=.45,step=height*initialScale+42,top=(SIZE-rows*step)/2;
  return <figure className="picture-puzzle picture-puzzle-reveal" data-reveal={reveal} data-assembly="active" aria-label="그림 조각 복원 과정">
   <div className="picture-puzzle-photo-frame"><svg className="picture-puzzle-assembly" viewBox="0 0 600 600" aria-hidden="true">
    {pieces.map((piece,index)=>{
     const t=Math.max(0,Math.min(1,(progress-piece*.045)/(.78-(count-1)*.045)));
     const f=t*t*(3-2*t),scale=initialScale+(1-initialScale)*f;
     const x=(15+(index%2)*300)*(1-f),y=(top+Math.floor(index/2)*step)*(1-f)+piece*height*f;
     const clip=clipPrefix+'-assembly-'+piece;
     return <g key={piece} className="picture-puzzle-assembly-strip" data-piece={piece} data-label={index+1} transform={`translate(${x} ${y}) scale(${scale}) translate(0 ${-piece*height})`}>
      <defs><clipPath id={clip} clipPathUnits="userSpaceOnUse"><rect x={0} y={piece*height} width={SIZE} height={height}/></clipPath></defs>
      <image href={photo.src} x="0" y="0" width={SIZE} height={SIZE} clipPath={'url(#'+clip+')'}/>
      <text x={SIZE/2} y={(piece+1)*height+30} textAnchor="middle" fontSize="38" fontWeight="800" fill="#593d2b" opacity={Math.max(0,1-progress*14)}>{index+1}번</text>
     </g>;
    })}
   </svg></div>
   <figcaption className="picture-puzzle-order">조각을 이어 맞추는 중</figcaption>
  </figure>;
 }
 if(reveal)return <figure className="picture-puzzle picture-puzzle-reveal" data-reveal={reveal} aria-label="복원된 그림">
  <div className="picture-puzzle-photo-frame"><img className="picture-puzzle-original" src={photo.src} alt={photo.alt} width={SIZE} height={SIZE}/></div>
  <figcaption className="picture-puzzle-order" aria-label={'위에서 아래로 복원한 조각 번호: '+order.join('번, ')+'번'}>{order.join(' → ')}</figcaption>
 </figure>;
 return <div className="picture-puzzle picture-puzzle-question" data-reveal={reveal} aria-label="번호가 붙은 그림 조각" style={{'--puzzle-rows':count,'--paired-rows':Math.ceil(count/2)} as CSSProperties}>
  {pieces.map((piece,index)=><div className="picture-puzzle-piece" key={piece}>
   <svg className="picture-puzzle-strip" viewBox={`0 ${piece*height} ${SIZE} ${height}`} width={SIZE} height={height} role="img" aria-label={`${index+1}번 그림 조각`}>
    <defs><clipPath id={clipPrefix+'-'+piece} clipPathUnits="userSpaceOnUse"><rect x={0} y={piece*height} width={SIZE} height={height}/></clipPath></defs>
    <image href={photo.src} x="0" y="0" width={SIZE} height={SIZE} clipPath={'url(#'+clipPrefix+'-'+piece+')'}/>
   </svg><b>{index+1}번</b>
  </div>)}
 </div>;
}
