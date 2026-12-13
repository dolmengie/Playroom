import type { BrainGameId } from './brainGames';
import { getDesignedRound } from './roundDesign';

export type GameChallenge = {
  prompt: string;
  visual: string;
  options: string[];
  answer: number;
  instruction: string;
  seconds: number;
  startSlot?: number;
  swaps?: [number, number][];
};

export function getChallenge(id: BrainGameId, round: number): GameChallenge {
  if (id === 'rice-thief') {
    const rounds: { startSlot: number; seconds: number; swaps: [number, number][] }[] = [
      { startSlot: 1, seconds: 25, swaps: [[0,3],[1,2],[0,1],[2,3],[1,3],[0,2],[0,3],[1,2]] },
      { startSlot: 3, seconds: 31, swaps: [[3,1],[0,2],[1,0],[2,3],[0,1],[3,2],[1,3],[0,2],[2,1],[3,0]] },
      { startSlot: 0, seconds: 37, swaps: [[0,2],[1,3],[2,1],[0,3],[1,2],[3,0],[0,1],[2,3],[1,3],[0,2],[3,1],[2,0]] },
    ];
    const roundData = rounds[Math.min(round, rounds.length - 1)];
    const slots = [0, 1, 2, 3];
    for (const [a, b] of roundData.swaps) [slots[a], slots[b]] = [slots[b], slots[a]];
    const answer = slots.indexOf(roundData.startSlot);
    return {
      prompt: '떡 먹은 종범이는 몇 번일까요?',
      visual: '',
      options: ['1번 종범이', '2번 종범이', '3번 종범이', '4번 종범이'],
      answer,
      instruction: '떡을 먹은 종범이를 눈으로 끝까지 따라가세요!',
      seconds: roundData.seconds,
      startSlot: roundData.startSlot,
      swaps: roundData.swaps,
    };
  }
  const design=getDesignedRound(id,round);
  if(!design)throw new Error('Unknown game: '+id);
  return design;
}
