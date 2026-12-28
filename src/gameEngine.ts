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
  swapWindows?:[number,number][];
};

export function getChallenge(id: BrainGameId, round: number, seed?:number, version?:2): GameChallenge {
  if (id === 'rice-thief') {
    const r=Math.max(0,Math.min(2,round)),actorCount=[6,8,10][r],random=roundRandom(seed??1729,r);
    const swaps:[number,number][]=[],swapWindows:[number,number][]=[];const startSlot=Math.floor(random()*actorCount),seconds=[20,19,18][r],waves=[10,13,16][r],pairs=[2,3,4][r],span=(seconds-5.2-1)/waves;
    // Shift adjacent boundaries together. The last beat still leaves one second to settle.
    const edge=(i:number)=>i+(version===2&&i>0&&i<waves?(i%2?1:-1)*.07:0);
    for(let wave=0;wave<waves;wave++){
      const beat=(f:number)=>5.2+(edge(wave)+f*(edge(wave+1)-edge(wave)))*span;
      const order=Array.from({length:actorCount},(_,i)=>i);
      for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
      // Every wave has disjoint pairs. Their starts overlap with slight offsets,
      // so tracking is difficult but no character is assigned to two moves.
      for(let pair=0;pair<pairs;pair++){const a=order[pair*2],b=order[pair*2+1],offset=pair*.065+random()*.04;
        swaps.push([a,b]);swapWindows.push([beat(offset),beat(Math.min(.97,offset+.65+random()*.07))]);}
    }
    const roundData={startSlot,seconds,swaps};
    const slots=Array.from({length:actorCount},(_,i)=>i);
    for(const [a,b] of swaps)[slots[a],slots[b]]=[slots[b],slots[a]];
    const answer = slots.indexOf(roundData.startSlot);
    return {
      prompt: '떡 먹은 종범이는 몇 번일까요?',
      visual: '',
      options: Array.from({length:actorCount},(_,i)=>(i+1)+'번 종범이'),
      actorCount,swapWindows,
      answer,
      instruction: '떡을 먹은 종범이를 눈으로 끝까지 따라가세요!',
      seconds: roundData.seconds,
      startSlot: roundData.startSlot,
      swaps: roundData.swaps,
    };
  }
  const design=getDesignedRound(id,round,seed,version);
  if(!design)throw new Error('Unknown game: '+id);
  // Presentation copy must not affect the deterministic option shuffle.
  if(id==='sprint')return {...design,prompt:['100m까지 1번 선수는 몇 m 더 가야 할까요?','100m까지 1번과 2번의 남은 거리 합은?','1번과 3번이 달린 거리의 차이는?'][round]??design.prompt};
  return design;
}

const slotLabel=(slot:number)=>slot+1;
// Evidence is computed from the exact round payload, never from a fresh random question.
export function answerEvidence(id:string,r:number,c:{options:string[];answer?:number;correctAnswer?:number;startSlot?:number;swaps?:[number,number][]},d?:SceneData):string{
 const a=c.options[c.correctAnswer??c.answer??0]||'',n=d?.numbers||[],t=d?.tokens||[],m=d?.motions||[],audio=d?.audio||[];
 switch(id){
 case 'rice-thief':{let slot=c.startSlot??0;const path=[slot+1];for(const [x,y] of c.swaps||[]){const next=slot===x?y:slot===y?x:slot;if(next!==slot)path.push(next+1);slot=next;}return '떡을 먹은 '+path[0]+'번이 '+(path.length-1)+'번 이동 → 최종 '+slotLabel(slot)+'번';}
 case 'spot-difference':return '표시된 위치 '+t.map((x,i)=>x!==d?.other?.[i]?i+1:0).filter(Boolean).join(', ')+' · 총 '+a;
 case 'missing-card':return '처음 배열의 '+((d?.marks?.[0]??0)+1)+'번째 카드가 '+a+'였습니다.';
 case 'night-visitor':case 'who-is-it':return (d?.clues||[]).join(' / ')+' → 모든 단서와 일치: '+a;
 case 'balloon-pop':return '날아간 풍선: '+Array.from({length:d?.marks?.[0]??0},(_,i)=>i+1).filter(x=>!n.includes(x)).join(', ')+'번 (정답 제외)';
 case 'count-fish':return (r===0?'전체':r===1?'파란 물고기':'복어')+'만 세면 '+a+'입니다.';
 case 'ringtone':return a+' 실제 전화벨이 마지막 문제 벨소리와 동일합니다.';
 case 'xylophone':return a+' 실로폰 연주와 마지막 연주의 음 높이와 순서가 같습니다.';
 case 'number-combo':return t.length?t.length+'자리 · '+(t.join('').match(/.{1,3}/g)??[]).join(' / '):'나온 순서대로 확인하세요.';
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

// Select once, before the question is shown. Persist the selected v2 seed,
// so scoring, pause/resume and previously saved rooms use the same generator.
export function familyQuestionSeed(id:BrainGameId,round:number,seed:number):number{
  if(round!==0||!['sprint','clock','count-fish','watermelon-seeds','rice-thief'].includes(id))return seed;
  for(let attempt=0;attempt<256;attempt++){
    const next=(seed+Math.imul(attempt,0x9e3779b9))>>>0;
    if(id==='rice-thief'){
      const c=getChallenge(id,0,next,2);
      let slot=c.startSlot!,moves=0;
      for(const [a,b] of c.swaps!){
        if(slot!==a&&slot!==b)continue;
        slot=slot===a?b:a;
        moves++;
      }
      if(moves>=3&&moves<=5)return next;
      continue;
    }
    const d=getDesignedRound(id,0,next,2)!;
    if(id==='sprint'&&d.numbers![0]%10===0)return next;
    if(id==='clock'&&d.numbers![1]%15===0)return next;
    if(id==='count-fish'&&d.tokens!.length<=11)return next;
    if(id==='watermelon-seeds'&&d.numbers![1]<=5)return next;
  }
  return seed;
}
