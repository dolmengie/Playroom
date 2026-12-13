import type { BrainGameId } from './brainGames';
import { getDesignedRound, roundRandom, MOTION_NAMES, type SceneData } from './roundDesign';

export type GameChallenge = {
  prompt: string;
  visual: string;
  options: string[];
  answer: number;
  instruction: string;
  seconds: number;
  startSlot?: number;
  swaps?: [number, number][];
  actorCount?:number;
};

export function getChallenge(id: BrainGameId, round: number, seed?:number): GameChallenge {
  if (id === 'rice-thief') {
    const r=Math.max(0,Math.min(2,round)),actorCount=[4,5,6][r],random=roundRandom(seed??1729,r);
    const swaps:[number,number][]=[];const startSlot=Math.floor(random()*actorCount);
    for(let i=0;i<[10,13,16][r];i++){let a=0,b=0;do{a=Math.floor(random()*actorCount);b=Math.floor(random()*actorCount);}while(a===b||(swaps.length>0&&swaps[swaps.length-1].includes(a)&&swaps[swaps.length-1].includes(b)));swaps.push([a,b]);}
    const roundData={startSlot,seconds:[23,21,20][r],swaps};
    const slots=Array.from({length:actorCount},(_,i)=>i);
    for(const [a,b] of swaps)[slots[a],slots[b]]=[slots[b],slots[a]];
    const answer = slots.indexOf(roundData.startSlot);
    return {
      prompt: '떡 먹은 종범이는 몇 번일까요?',
      visual: '',
      options: Array.from({length:actorCount},(_,i)=>(i+1)+'번 종범이'),
      actorCount,
      answer,
      instruction: '떡을 먹은 종범이를 눈으로 끝까지 따라가세요!',
      seconds: roundData.seconds,
      startSlot: roundData.startSlot,
      swaps: roundData.swaps,
    };
  }
  const design=getDesignedRound(id,round,seed);
  if(!design)throw new Error('Unknown game: '+id);
  return design;
}

// Evidence is computed from the exact round payload, never from a fresh random question.
export function answerEvidence(id:string,r:number,c:{options:string[];answer?:number;correctAnswer?:number;startSlot?:number;swaps?:[number,number][]},d?:SceneData):string{
 const a=c.options[c.correctAnswer??c.answer??0]||'',n=d?.numbers||[],t=d?.tokens||[],m=d?.motions||[],audio=d?.audio||[];
 switch(id){
 case 'rice-thief':{let slot=c.startSlot??0;const path=[slot+1];for(const [x,y] of c.swaps||[]){const next=slot===x?y:slot===y?x:slot;if(next!==slot)path.push(next+1);slot=next;}return '떡 먹은 사람의 이동: '+path.join(' → ')+'번';}
 case 'spot-difference':return '표시된 위치 '+t.map((x,i)=>x!==d?.other?.[i]?i+1:0).filter(Boolean).join(', ')+' · 총 '+a;
 case 'missing-card':return '처음 배열의 '+((d?.marks?.[0]??0)+1)+'번째 카드가 '+a+'였습니다.';
 case 'night-visitor':case 'who-is-it':return (d?.clues||[]).join(' / ')+' → 모든 단서와 일치: '+a;
 case 'balloon-pop':return '터진 순서: '+n.join(' → ');
 case 'count-fish':return (r===0?'전체':r===1?'파란 물고기':'복어')+'만 세면 '+a+'입니다.';
 case 'ringtone':case 'xylophone':return a+' 비교 음원과 문제 음원의 음 높이·순서·쉼이 같습니다. 다시 듣기로 확인하세요.';
 case 'number-combo':return '등장 순서: '+t.join(' → ');
 case 'clock':return '짧은 바늘은 '+n[0]+'시, 긴 바늘은 '+n[1]+'분입니다.';
 case 'watermelon-seeds':return '전체 '+(n[0]+n[1])+'개 − 흰 씨 '+n[1]+'개 = 검은 씨 '+n[0]+'개';
 case 'target':return n.join(' + ')+' = '+a;
 case 'fart-count':return '소리 '+audio.map((v,i)=>v?i+1:0).filter(Boolean).join(', ')+'번째 · 무음 제외 '+a;
 case 'can-can':case 'dance-dance':return '동작 순서: '+m.map(x=>MOTION_NAMES[x]||x).join(' → ');
 case 'sprint':return r===0?'100 − '+n[0]+' = '+a:r===1?'(100 − '+n[0]+') + (100 − '+n[1]+') = '+a:n[2]+' − '+n[0]+' = '+a;
 case 'stepping-stones':return '위에서 아래로: '+n.map(x=>x+1).join(' → ');
 case 'shapes':return '반복 단위: '+(d?.other||[]).join(' ')+' · 다음 도형 '+a;
 case 'picture-puzzle':return '원본을 위에서 아래로 복원: '+a.replaceAll('-',' → ');
 default:return '정답: '+a;
 }
}
