import type { BrainGameId } from './brainGames';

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

const C: Record<Exclude<BrainGameId, 'rice-thief'>, GameChallenge[]> = {
  'spot-difference': [
    {prompt:'두 그림 중 오른쪽 그림에만 있는 것은?',visual:'🌳 🏠 ☀️ 🐈\n🌳 🏠 🌙 🐈',options:['해','달','고양이','나무'],answer:1,instruction:'두 장면을 자세히 비교하세요.',seconds:18},
    {prompt:'두 그림에서 달라진 동물은?',visual:'🐶 🐱 🐰 🐻\n🐶 🐱 🐸 🐻',options:['강아지','고양이','토끼','곰'],answer:2,instruction:'바뀐 그림을 찾아보세요.',seconds:18},
    {prompt:'두 번째 장면에서 사라진 것은?',visual:'🍎 🍌 🍇 🍓\n🍎 🍌　 🍓',options:['사과','바나나','포도','딸기'],answer:2,instruction:'사라진 과일을 고르세요.',seconds:18},
  ],
  'missing-card': [
    {prompt:'잠깐 공개된 카드 중 사라진 카드는?',visual:'🂡  🂢  🂣  🂤  🂥\n🂡  🂢  ❔  🂤  🂥',options:['A 카드','2 카드','3 카드','4 카드'],answer:2,instruction:'카드 배열을 기억하세요.',seconds:15},
    {prompt:'사라진 과일 카드는?',visual:'🍎 🍐 🍊 🍋 🍉\n🍎 🍐 ❔ 🍋 🍉',options:['사과','배','오렌지','수박'],answer:2,instruction:'카드를 기억하고 맞히세요.',seconds:15},
    {prompt:'사라진 동물 카드는?',visual:'🐯 🦁 🐸 🐵 🐼\n🐯 🦁 ❔ 🐵 🐼',options:['호랑이','사자','개구리','원숭이'],answer:2,instruction:'사라진 카드를 고르세요.',seconds:12},
  ],
  'night-visitor': [
    {prompt:'발자국과 남은 흔적으로 볼 때 방문한 손님은?',visual:'🌙 어두운 밤\n🐾🐾 + 🥕',options:['🐰 토끼','🐻 곰','🐱 고양이','🦊 여우'],answer:0,instruction:'단서를 조합해 추리하세요.',seconds:20},
    {prompt:'창가에 남은 깃털의 주인은?',visual:'🌙 창문 앞 작은 깃털 🪶',options:['🐦 새','🐶 강아지','🐸 개구리','🐢 거북이'],answer:0,instruction:'흔적을 보고 추리하세요.',seconds:18},
    {prompt:'바닥에 남은 바나나 껍질과 큰 발자국의 주인은?',visual:'🍌 👣 👣',options:['🐵 원숭이','🐰 토끼','🐱 고양이','🐧 펭귄'],answer:0,instruction:'마지막 단서를 확인하세요.',seconds:18},
  ],
  'balloon-pop': [
    {prompt:'별 모양 풍선을 터뜨리세요!',visual:'🎈  🎈  🌟  🎈  🎈',options:['1번 풍선','2번 풍선','3번 별 풍선','4번 풍선'],answer:2,instruction:'목표를 빠르게 선택하세요.',seconds:8},
    {prompt:'하트 풍선만 터뜨리세요!',visual:'💙 🎈 💗 🎈 💛',options:['파랑','일반','분홍 하트','노랑'],answer:2,instruction:'목표 풍선을 찾으세요.',seconds:8},
    {prompt:'왕관 풍선을 터뜨리세요!',visual:'🎈 👑 🎈 🎈 🎈',options:['1번','2번','3번','4번'],answer:1,instruction:'신호에 반응하세요.',seconds:8},
  ],
  'count-fish': [
    {prompt:'수족관을 지나간 물고기는 모두 몇 마리?',visual:'🐠 🐟 🐡 🐠 🐟',options:['3마리','4마리','5마리','6마리'],answer:2,instruction:'물고기 수를 세세요.',seconds:15},
    {prompt:'파란 물고기는 몇 마리?',visual:'🐟 🐠 🐟 🐡 🐟 🐠',options:['2마리','3마리','4마리','5마리'],answer:1,instruction:'색깔별로 세어보세요.',seconds:15},
    {prompt:'복어는 몇 마리일까요?',visual:'🐡 🐠 🐡 🐟 🐡 🐠',options:['1마리','2마리','3마리','4마리'],answer:2,instruction:'목표 물고기만 세세요.',seconds:12},
  ],
  'ringtone': [
    {prompt:'띠링-띠링! 이 벨소리의 주인은?',visual:'☎️ ♪ 띠링 · 띠링 ♪',options:['할머니 전화','학교 종','초인종','알람'],answer:0,instruction:'리듬 패턴을 기억하세요.',seconds:15},
    {prompt:'따르릉-따르릉-따르릉! 무엇의 소리?',visual:'📞 ♪ 따르릉 × 3',options:['전화벨','전자레인지','자전거 벨','현관 초인종'],answer:0,instruction:'반복되는 소리를 구별하세요.',seconds:15},
    {prompt:'딩동-딩동! 어떤 소리일까요?',visual:'🚪 ♪ 딩동 · 딩동 ♪',options:['전화벨','초인종','알람','학교 종'],answer:1,instruction:'소리의 특징을 기억하세요.',seconds:12},
  ],
  'number-combo': [
    {prompt:'공개된 숫자를 순서대로 조합하세요.',visual:'🔢  4 → 1 → 7',options:['417','471','147','714'],answer:0,instruction:'숫자 순서를 기억하세요.',seconds:15},
    {prompt:'숫자 암호를 입력하세요.',visual:'🔢  2 → 8 → 5 → 3',options:['2853','2583','8235','3528'],answer:0,instruction:'순서대로 기억하세요.',seconds:15},
    {prompt:'마지막 숫자 조합은?',visual:'🔢  9 → 3 → 6 → 1',options:['9361','9631','1396','6193'],answer:0,instruction:'숫자 순서에 집중하세요.',seconds:12},
  ],
  'clock': [
    {prompt:'시계가 가리키는 시간은?',visual:'🕒',options:['3시','6시','9시','12시'],answer:0,instruction:'시침과 분침을 확인하세요.',seconds:15},
    {prompt:'긴 바늘은 12, 짧은 바늘은 7을 가리켜요.',visual:'🕖',options:['5시','6시','7시','8시'],answer:2,instruction:'시각을 읽어보세요.',seconds:15},
    {prompt:'긴 바늘은 6, 짧은 바늘은 2와 3 사이예요.',visual:'🕝',options:['2시','2시 30분','3시 30분','6시 10분'],answer:1,instruction:'몇 시 몇 분인지 맞히세요.',seconds:12},
  ],
  'watermelon-seeds': [
    {prompt:'수박 속 검은 씨앗은 몇 개?',visual:'🍉  ● ● ● ● ● ●',options:['4개','5개','6개','7개'],answer:2,instruction:'검은 씨앗만 세세요.',seconds:15},
    {prompt:'씨앗 개수를 세어보세요.',visual:'🍉  ● ● ● ● ● ● ● ●',options:['6개','7개','8개','9개'],answer:2,instruction:'빠뜨리지 말고 세세요.',seconds:15},
    {prompt:'이번 수박의 씨앗은 몇 개?',visual:'🍉  ● ● ● ● ● ● ● ● ● ●',options:['8개','9개','10개','11개'],answer:2,instruction:'마지막으로 정확하게 세세요.',seconds:12},
  ],
  'target': [
    {prompt:'과녁의 중심 점수는?',visual:'🎯  바깥 10점 · 안쪽 50점 · 중심 100점',options:['10점','25점','50점','100점'],answer:3,instruction:'가장 안쪽 점수를 고르세요.',seconds:10},
    {prompt:'화살이 두 번째 원에 맞았어요. 점수는?',visual:'🎯  바깥 10 → 중간 30 → 안쪽 60 → 중심 100',options:['10점','30점','60점','100점'],answer:1,instruction:'맞힌 위치를 확인하세요.',seconds:10},
    {prompt:'세 발의 점수 합계는?',visual:'🎯  10점 + 30점 + 60점',options:['90점','100점','110점','120점'],answer:2,instruction:'점수를 더하세요.',seconds:12},
  ],
  'xylophone': [
    {prompt:'들려준 음의 순서는?',visual:'🎹  도 → 미 → 솔',options:['도-미-솔','도-솔-미','미-도-솔','솔-미-도'],answer:0,instruction:'음의 순서를 기억하세요.',seconds:15},
    {prompt:'다음 음 순서를 고르세요.',visual:'🎹  레 → 파 → 라 → 도',options:['레-파-라-도','레-라-파-도','파-레-도-라','도-라-파-레'],answer:0,instruction:'순서대로 기억하세요.',seconds:15},
    {prompt:'마지막 연주 순서는?',visual:'🎹  미 → 도 → 솔 → 레',options:['미-도-솔-레','미-솔-도-레','레-솔-도-미','도-미-레-솔'],answer:0,instruction:'마지막까지 집중하세요.',seconds:12},
  ],
  'fart-count': [
    {prompt:'방귀 소리가 몇 번 났을까요?',visual:'💨 뿡!  뿡!  뿡!',options:['1번','2번','3번','4번'],answer:2,instruction:'횟수를 세어보세요.',seconds:12},
    {prompt:'이번에는 몇 번일까요?',visual:'💨 뿡!  뿡!  뿡!  뿡!  뿡!',options:['3번','4번','5번','6번'],answer:2,instruction:'소리 횟수를 기억하세요.',seconds:12},
    {prompt:'마지막 방귀 횟수는?',visual:'💨 뿡!  뿡!',options:['1번','2번','3번','4번'],answer:1,instruction:'정확히 세세요.',seconds:10},
  ],
  'can-can': [
    {prompt:'세 캐릭터가 보여준 동작 순서는?',visual:'🐰 🙌  🐻 🦵  🐱 💃',options:['손들기-발차기-회전','발차기-회전-손들기','회전-손들기-발차기','손들기-회전-발차기'],answer:0,instruction:'동작 순서를 기억하세요.',seconds:15},
    {prompt:'동작 순서를 맞히세요.',visual:'🐼 💃  🐸 🙌  🦊 🦵',options:['회전-손들기-발차기','손들기-발차기-회전','발차기-회전-손들기','회전-발차기-손들기'],answer:0,instruction:'세 동작을 기억하세요.',seconds:15},
    {prompt:'마지막 동작은 무엇이었나요?',visual:'🐯 🦵  🐨 🙌  🐵 💃',options:['손들기','발차기','회전','점프'],answer:2,instruction:'순서를 되짚어보세요.',seconds:12},
  ],
  'sprint': [
    {prompt:'100m 결승선까지 남은 거리는?',visual:'🏃 ━━━━━━━━━ 🏁\n출발  25m  50m  75m  100m',options:['25m','50m','75m','100m'],answer:2,instruction:'팀이 함께 달려 결승선을 향하세요.',seconds:12},
    {prompt:'팀원 3명이 각각 20m씩 달렸어요. 총 몇 m?',visual:'🏃‍♀️ 20m + 🏃 20m + 🏃‍♂️ 20m',options:['40m','50m','60m','80m'],answer:2,instruction:'팀 기록을 합산하세요.',seconds:12},
    {prompt:'결승까지 30m 남았고 10m를 달렸어요. 남은 거리는?',visual:'🏃 30m → 10m 전진',options:['10m','15m','20m','25m'],answer:2,instruction:'남은 거리를 계산하세요.',seconds:10},
  ],
  'stepping-stones': [
    {prompt:'안전한 징검다리만 밟아 건너세요.',visual:'🪨   🌊   🪨   🌊\n🌊   🪨   🌊   🪨',options:['왼쪽-오른쪽-왼쪽','오른쪽-왼쪽-오른쪽','왼쪽-왼쪽-오른쪽','오른쪽-오른쪽-왼쪽'],answer:0,instruction:'안전한 발판 경로를 찾으세요.',seconds:15},
    {prompt:'물에 빠지지 않는 경로는?',visual:'🪨 🌊 🪨\n🌊 🪨 🌊\n🪨 🌊 🪨',options:['좌-중-우','우-중-좌','좌-좌-우','중-중-중'],answer:0,instruction:'발판을 연결하세요.',seconds:15},
    {prompt:'마지막 다리의 안전한 발판은?',visual:'🌊 🪨 🌊 🪨',options:['1번','2번','3번','4번'],answer:1,instruction:'안전한 돌을 고르세요.',seconds:12},
  ],
  'dance-dance': [
    {prompt:'댄스 동작을 순서대로 따라 하세요.',visual:'💃 → 🙌 → 🦵 → 🌀',options:['회전-손들기-발차기','춤-손들기-발차기-회전','손들기-춤-회전-발차기','발차기-춤-손들기-회전'],answer:1,instruction:'화면의 동작을 순서대로 기억하세요.',seconds:15},
    {prompt:'이번 동작 순서는?',visual:'🦵 → 🌀 → 🙌',options:['발차기-회전-손들기','회전-손들기-발차기','손들기-발차기-회전','발차기-손들기-회전'],answer:0,instruction:'리듬에 맞춰 동작을 떠올리세요.',seconds:12},
    {prompt:'가장 마지막 동작은?',visual:'🙌 → 💃 → 🦵 → 🌀',options:['손들기','춤','발차기','회전'],answer:3,instruction:'마지막 동작을 고르세요.',seconds:12},
  ],
  'shapes': [
    {prompt:'다음에 올 도형은?',visual:'🔺 🔵 🔺 🔵 🔺 ?',options:['🔺','🔵','🟩','⭐'],answer:1,instruction:'반복되는 규칙을 찾으세요.',seconds:15},
    {prompt:'도형의 크기가 커지는 순서입니다. 다음은?',visual:'▪️ ◾ ⬛ ?',options:['▫️','⬛','🟥','🔲'],answer:2,instruction:'크기 규칙을 찾으세요.',seconds:15},
    {prompt:'다음 숫자 도형은?',visual:'🔴 🟡 🟡 🔴 🟡 🟡 ?',options:['🔴','🟡','🔵','🟢'],answer:0,instruction:'색깔 패턴을 확인하세요.',seconds:12},
  ],
  'picture-puzzle': [
    {prompt:'그림 조각을 올바르게 배열한 것은?',visual:'🧩 [하늘] [나무] [땅]',options:['하늘-나무-땅','땅-하늘-나무','나무-땅-하늘','하늘-땅-나무'],answer:0,instruction:'그림의 위아래 관계를 맞추세요.',seconds:18},
    {prompt:'동물 그림을 완성하는 순서는?',visual:'🧩 [귀] [얼굴] [몸통]',options:['귀-얼굴-몸통','몸통-귀-얼굴','얼굴-몸통-귀','귀-몸통-얼굴'],answer:0,instruction:'그림 조각의 위치를 추리하세요.',seconds:18},
    {prompt:'풍경 퍼즐의 올바른 순서는?',visual:'🧩 [산] [집] [길]',options:['산-집-길','길-산-집','집-길-산','산-길-집'],answer:0,instruction:'풍경의 배치를 생각하세요.',seconds:15},
  ],
  'who-is-it': [
    {prompt:'나는 귀가 길고 당근을 좋아해요. 누구일까요?',visual:'🥕 👂👂',options:['🐰 토끼','🐻 곰','🐱 고양이','🐸 개구리'],answer:0,instruction:'단서를 읽고 정체를 맞히세요.',seconds:15},
    {prompt:'나는 목이 길고 나뭇잎을 먹어요. 누구일까요?',visual:'🌿 🦒',options:['🐘 코끼리','🦒 기린','🦁 사자','🐵 원숭이'],answer:1,instruction:'특징을 조합하세요.',seconds:15},
    {prompt:'나는 밤에 눈이 반짝이고 부엉부엉 울어요.',visual:'🌙 🦉',options:['🦉 부엉이','🐔 닭','🐧 펭귄','🦆 오리'],answer:0,instruction:'마지막 정체를 맞히세요.',seconds:12},
  ],
};

export function getChallenge(id: BrainGameId, round: number): GameChallenge {
  if (id === 'rice-thief') {
    const rounds: { startSlot: number; seconds: number; swaps: [number, number][] }[] = [
      { startSlot: 1, seconds: 22, swaps: [[0,3],[1,2],[0,1],[2,3],[1,3],[0,2],[0,3],[1,2],[0,1],[2,3],[1,3],[0,2]] },
      { startSlot: 3, seconds: 25, swaps: [[3,1],[0,2],[1,0],[2,3],[0,1],[3,2],[1,3],[0,2],[2,1],[3,0],[1,2],[0,3],[2,0],[1,3]] },
      { startSlot: 0, seconds: 28, swaps: [[0,2],[1,3],[2,1],[0,3],[1,2],[3,0],[0,1],[2,3],[1,3],[0,2],[3,1],[2,0],[1,2],[3,0],[0,3],[1,2]] },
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
  const list = C[id];
  return list[Math.min(round, list.length - 1)];
}
