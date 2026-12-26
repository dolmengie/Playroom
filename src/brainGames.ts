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
  { id: 'rice-thief', title: '떡 먹은 종범이', category: '관찰력', description: '떡을 먹은 캐릭터를 자리 바꾸기 끝까지 추적하세요.', available: true },
  { id: 'spot-difference', title: '다른 그림 찾기', category: '관찰력', description: '두 과일 가게 그림을 비교해 달라진 물건의 개수를 맞히세요.', available: true },
  { id: 'missing-card', title: '없는 카드 찾기', category: '기억력', description: '공개된 카드 중 사라진 카드를 맞히세요.', available: true },
  { id: 'night-visitor', title: '밤손님 종범이', category: '추리력', description: '단서를 보고 밤에 다녀간 손님을 추리하세요.', available: true },
  { id: 'balloon-pop', title: '풍선 터트리기', category: '순발력', description: '풍선이 터지는 번호 순서를 기억하고 직접 입력하세요.', available: true },
  { id: 'count-fish', title: '물고기 세기', category: '관찰력', description: '화면에 등장한 물고기의 수를 세세요.', available: true },
  { id: 'ringtone', title: '전화벨소리 맞히기', category: '청각', description: '실제 전화벨 4개를 듣고 마지막 벨소리와 같은 번호를 찾으세요.', available: true },
  { id: 'number-combo', title: '숫자 조합', category: '기억력', description: '순서대로 공개된 숫자를 기억해 입력하세요.', available: true },
  { id: 'clock', title: '시계 문제', category: '추리력', description: '시계의 시침과 분침을 보고 시간을 맞히세요.', available: true },
  { id: 'watermelon-seeds', title: '수박씨 세기', category: '관찰력', description: '수박 단면의 씨앗 개수를 세세요.', available: true },
  { id: 'target', title: '과녁 문제', category: '순발력', description: '과녁의 화살 점수를 합산하세요.', available: true },
  { id: 'xylophone', title: '실로폰 음 맞히기', category: '청각', description: '음의 높이와 멜로디 순서가 같은 실로폰 연주를 찾으세요.', available: true },
  { id: 'fart-count', title: '방귀 횟수 맞히기', category: '청각', description: '효과음이 몇 번 울렸는지 맞히세요.', available: true },
  { id: 'can-can', title: '캉캉춤 삼총사', category: '관찰력', description: '세 캐릭터가 보여준 동작 순서를 맞히세요.', available: false },
  { id: 'sprint', title: '100m 달리기', category: '신체', description: '세 선수의 기록을 읽고 결승선까지 남은 거리를 맞히세요.', available: true },
  { id: 'stepping-stones', title: '징검다리 건너기', category: '추리력', description: '빛난 발판의 번호 순서를 기억하세요.', available: true },
  { id: 'dance-dance', title: '종범이의 댄스 댄스', category: '신체', description: '화면의 동작 순서를 기억하세요.', available: true },
  { id: 'shapes', title: '도형 문제', category: '추리력', description: '도형의 규칙을 찾아 다음 도형을 고르세요.', available: true },
  { id: 'picture-puzzle', title: '그림 퍼즐', category: '추리력', description: '섞인 조각의 원래 배치를 찾아내세요.', available: true },
  { id: 'who-is-it', title: '누구일까요?', category: '추리력', description: '단서를 조합해 인물의 정체를 맞히세요.', available: false },
];

// Retired IDs remain resolvable for existing rooms, but cannot be selected.
export const AVAILABLE_GAMES = BRAIN_GAMES.filter(g => g.available);
