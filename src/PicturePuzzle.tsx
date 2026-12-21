import {useId} from 'react';
const SIZE=600;
const PHOTOS=[
 {src:'/images/puzzle/red-panda.webp',alt:'나무 위의 레서판다'},
 {src:'/images/puzzle/tiger.webp',alt:'나무 위의 호랑이'},
 {src:'/images/puzzle/canal.webp',alt:'운하와 다채로운 건물'}
] as const;
const EXAMPLE={src:'/images/puzzle/snowglobe.webp',alt:'크리스마스 스노우볼'};

export function PicturePuzzle({pieces,round,'data-reveal':reveal,example=false}:{pieces:number[];round:number;'data-reveal':boolean;example?:boolean}){
 const clipPrefix='puzzle-'+useId().replace(/[^a-zA-Z0-9_-]/g,'_');
 const photo=example?EXAMPLE:PHOTOS[round]??PHOTOS[0];
 const count=pieces.length;
 if(![4,5,6].includes(count)||new Set(pieces).size!==count||pieces.some(i=>!Number.isInteger(i)||i<0||i>=count))return null;
 const height=SIZE/count;
 const order=Array.from({length:count},(_,i)=>pieces.indexOf(i)+1);
 if(reveal)return <figure className="picture-puzzle picture-puzzle-reveal" data-reveal={reveal} aria-label="복원된 그림">
  <div className="picture-puzzle-photo-frame"><img className="picture-puzzle-original" src={photo.src} alt={photo.alt} width={SIZE} height={SIZE}/></div>
  <figcaption className="picture-puzzle-order" aria-label={'위에서 아래로 복원한 조각 번호: '+order.join('번, ')+'번'}>{order.join(' → ')}</figcaption>
 </figure>;
 return <div className="picture-puzzle picture-puzzle-question" data-reveal={reveal} aria-label="번호가 붙은 그림 조각" style={{gridTemplateRows:'repeat('+Math.ceil(count/2)+', minmax(0,1fr))'}}>
  {pieces.map((piece,index)=><div className="picture-puzzle-piece" key={piece}>
   <svg className="picture-puzzle-strip" viewBox={`0 ${piece*height} ${SIZE} ${height}`} width={SIZE} height={height} role="img" aria-label={`${index+1}번 그림 조각`}>
    <defs><clipPath id={clipPrefix+'-'+piece} clipPathUnits="userSpaceOnUse"><rect x={0} y={piece*height} width={SIZE} height={height}/></clipPath></defs>
    <image href={photo.src} x="0" y="0" width={SIZE} height={SIZE} clipPath={'url(#'+clipPrefix+'-'+piece+')'}/>
   </svg><b>{index+1}번</b>
  </div>)}
 </div>;
}
