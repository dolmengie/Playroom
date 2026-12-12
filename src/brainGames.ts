export type BrainGameId =
  | 'rice-thief' | 'spot-difference' | 'missing-card' | 'night-visitor'
  | 'balloon-pop' | 'count-fish' | 'ringtone' | 'number-combo'
  | 'clock' | 'watermelon-seeds' | 'target' | 'xylophone'
  | 'fart-count' | 'can-can' | 'sprint' | 'stepping-stones'
  | 'dance-dance' | 'shapes' | 'picture-puzzle' | 'who-is-it';

export type BrainGameDefinition = {
  id: BrainGameId;
  title: string;
  category: '관찰력' | '기억력' | '순발력' | '추리력' | '청각' | '신체';
  description: string;
  available: boolean;
};

export const BRAIN_GAMES: BrainGameDefinition[] = [
  { id: 'rice-thief', title: '떡 먹은 용만이', category: '관찰력', description: '떡을 먹은 캐릭터를 끝까지 추적하세요.', available: true },
  { id: 'spot-difference', title: '다른 그림 찾기', category: '관찰력', description: '두 장면에서 달라진 곳을 찾아내세요.', available: false },
  { id: 'missing-card', title: '없는 카드 찾기', category: '기억력', description: '잠깐 공개된 카드 중 사라진 카드를 맞히세요.', available: false },
  { id: 'night-visitor', title: '밤손님 용만이', category: '추리력', description: '어둠 속에 다녀간 손님을 추리하세요.', available: false },
  { id: 'balloon-pop', title: '풍선 터트리기', category: '순발력', description: '신호에 맞춰 풍선을 빠르게 터트리세요.', available: false },
  { id: 'count-fish', title: '물고기 세기', category: '관찰력', description: '화면을 지나간 물고기의 수를 세세요.', available: false },
  { id: 'ringtone', title: '전화벨소리 맞히기', category: '청각', description: '들려주는 벨소리의 주인을 맞히세요.', available: false },
  { id: 'number-combo', title: '숫자 조합', category: '기억력', description: '순서대로 공개된 숫자를 기억해 조합하세요.', available: false },
  { id: 'clock', title: '시계 문제', category: '추리력', description: '시계 그림을 보고 시간을 맞히세요.', available: false },
  { id: 'watermelon-seeds', title: '수박씨 세기', category: '관찰력', description: '수박 속 씨앗의 개수를 세세요.', available: false },
  { id: 'target', title: '과녁 문제', category: '순발력', description: '움직이는 과녁의 정답 위치를 맞히세요.', available: false },
  { id: 'xylophone', title: '실로폰 음 맞히기', category: '청각', description: '들려준 음의 순서를 기억하세요.', available: false },
  { id: 'fart-count', title: '방귀 횟수 맞히기', category: '기억력', description: '효과음이 몇 번 났는지 맞히세요.', available: false },
  { id: 'can-can', title: '캉캉춤 삼총사', category: '관찰력', description: '세 캐릭터의 동작 순서를 기억하세요.', available: false },
  { id: 'sprint', title: '100m 달리기', category: '신체', description: '팀원들이 힘을 모아 결승선까지 달리세요.', available: false },
  { id: 'stepping-stones', title: '징검다리 건너기', category: '추리력', description: '안전한 발판을 찾아 끝까지 건너세요.', available: false },
  { id: 'dance-dance', title: '용만이의 댄스 댄스', category: '신체', description: '화면의 동작을 리듬에 맞춰 따라 하세요.', available: false },
  { id: 'shapes', title: '도형 문제', category: '추리력', description: '규칙에 맞는 도형을 찾아내세요.', available: false },
  { id: 'picture-puzzle', title: '그림 퍼즐', category: '추리력', description: '조각을 맞춰 숨겨진 그림을 완성하세요.', available: false },
  { id: 'who-is-it', title: '누구일까요?', category: '추리력', description: '단서를 보고 정체를 맞혀보세요.', available: false },
];

export const RICE_THIEF_ROUNDS = [
  { target: 1, order: [2, 0, 1], seconds: 15 },
  { target: 3, order: [1, 3, 0, 2], seconds: 15 },
  { target: 0, order: [2, 1, 3, 0], seconds: 12 },
];
