import {Portrait} from './Character';
const titles=['떡 먹은 종범이','없는 카드 찾기','시계 문제','과녁 문제','실로폰 음 맞히기'];
const instructions=['누가 떡을 먹었을까?','사라진 카드 한 장은?','지금 몇 시 몇 분?','과녁 점수의 합은?','같은 멜로디를 찾아라!'];
const tags=['관찰력','기억력','추리력','순발력','청각'];
export function ComicGamePanel({index}:{index:number}){
 return <><div className="comic-halftone" aria-hidden="true"/><div className="comic-speedburst" aria-hidden="true"/><span className="comic-impact-word" aria-hidden="true">{['팟!','슉!','번쩍!','쾅!','짜잔!'][index]}</span><div className="comic-heading"><span className="comic-index">{String(index+1).padStart(2,'0')}</span><span className="comic-tag">{tags[index]}</span><strong>{titles[index]}</strong></div>
 <div className="comic-example">
 {index===0?<div className="comic-rice-scene">{[0,1,2].map(i=><div key={i}><Portrait face={i===1?'smile':'neutral'}/><b>{i===1?'?':i+1}</b></div>)}</div>:
 index===1?<svg viewBox="0 0 132 48" aria-hidden="true">{[0,1,2].map(i=><g key={i} transform={'translate('+(10+i*40)+' 3)'}><rect width="32" height="42" rx="4" fill={i===1?'#14223b':'#fff5df'} stroke={i===1?'#eed18b':'#dcae72'} strokeWidth="1.5" strokeDasharray={i===1?'3 2':undefined}/><text x="16" y="28" fontSize="19" textAnchor="middle" fill={i===1?'#ffe59f':'#a84152'} fontWeight="900">{['A','?','K'][i]}</text></g>)}</svg>:
 index===2?<svg viewBox="0 0 132 48" aria-hidden="true"><circle cx="34" cy="24" r="21" fill="#fff3d8" stroke="#e5b968" strokeWidth="2"/>{[0,1,2,3,4,5,6,7,8,9,10,11].map(i=><path key={i} d="M34 6V10" stroke="#2c3d56" transform={'rotate('+i*30+' 34 24)'}/>)}<path d="M34 24L26 16M34 24L45 32" stroke="#a6414b" strokeWidth="2.8" strokeLinecap="round"/><circle cx="34" cy="24" r="2" fill="#293952"/><text x="98" y="30" textAnchor="middle" fontSize="19" fontWeight="900" fill="#ffe6a4">?:??</text></svg>:
 index===3?<svg viewBox="0 0 132 48" aria-hidden="true">{[22,17,11,5].map((v,i)=><circle key={v} cx="35" cy="24" r={v} fill={i%2?'#fff1d3':'#b94854'} stroke="#eccb82" strokeWidth=".7"/>)}<path d="M35 24L57 5M47 6L57 5 56 15" fill="none" stroke="#ffdf8b" strokeWidth="2.7"/><text x="98" y="30" textAnchor="middle" fontSize="16" fontWeight="900" fill="#ffe6a4">5+?</text></svg>:
 <svg viewBox="0 0 132 48" aria-hidden="true">{['#d96768','#e9ad57','#ecd27b','#58b8ac','#629dcc'].map((v,i)=><rect key={v} x={6+i*16} y={5+i*2} width="12" height={38-i*4} rx="3" fill={v} stroke="#fff1cd" strokeWidth=".7"/>)}<path d="M98 7V30Q98 38 91 38Q82 38 85 32Q88 27 98 30M98 7L118 3V25Q118 32 111 33Q103 33 104 27Q107 22 118 25" fill="#f5d88f" stroke="#f5d88f" strokeWidth="2"/></svg>}
 <p>{instructions[index]}</p></div></>;
}
