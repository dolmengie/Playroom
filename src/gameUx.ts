// One contract for host explanation and participant input. No answer content here.
export const GAME_UX:Record<string,readonly [string,string,string]>={
  "rice-thief": [
    "떡을 먹은 종범이의 이동을 끝까지 따라가세요.",
    "마지막 위치의 번호를 누르고 제출하세요.",
    "위치 번호"
  ],
  "spot-difference": [
    "두 그림의 같은 위치를 비교하세요.",
    "다른 물건의 개수만 숫자로 입력하고 제출하세요.",
    "개수"
  ],
  "missing-card": [
    "처음 공개된 카드를 기억하세요.",
    "사라진 카드 하나를 고르고 제출하세요.",
    "카드 선택"
  ],
  "night-visitor": [
    "모자·배지·소품 단서를 비교하세요.",
    "모든 단서에 맞는 손님을 고르고 제출하세요.",
    "인물 선택"
  ],
  "balloon-pop": [
    "터진 풍선의 순서만 기억하세요. 날아간 풍선은 제외합니다.",
    "터진 순서대로 번호를 누르고 제출하세요.",
    "순서 입력"
  ],
  "count-fish": [
    "문제에서 지정한 물고기만 세세요.",
    "물고기 수를 숫자로 입력하고 제출하세요.",
    "마릿수"
  ],
  "ringtone": [
    "실제 전화벨 1~4번을 듣고 마지막 벨소리를 기억하세요.",
    "같은 전화벨의 번호 하나를 선택하고 제출하세요.",
    "벨소리 번호"
  ],
  "number-combo": [
    "숫자가 나온 순서를 기억하세요.",
    "숫자를 본 순서 그대로 입력하고 제출하세요.",
    "순서 입력"
  ],
  "clock": [
    "짧은 시침과 긴 분침을 확인하세요.",
    "시와 분이 모두 맞는 선택지를 고르고 제출하세요.",
    "시간 선택"
  ],
  "watermelon-seeds": [
    "흰 씨는 빼고 검은 수박씨만 세세요.",
    "검은 씨 개수를 숫자로 입력하고 제출하세요.",
    "개수"
  ],
  "target": [
    "화살이 꽂힌 과녁 점수를 확인하세요.",
    "모든 화살 점수의 합을 입력하고 제출하세요.",
    "합계 점수"
  ],
  "xylophone": [
    "실로폰의 음 높낮이와 멜로디 순서를 들으세요.",
    "마지막 연주와 같은 멜로디의 번호를 선택하고 제출하세요.",
    "멜로디 번호"
  ],
  "fart-count": [
    "실제로 들린 방귀 소리만 세세요.",
    "소리가 난 횟수를 숫자로 입력하고 제출하세요.",
    "횟수"
  ],
  "can-can": [
    "왼쪽·가운데·오른쪽 사람의 동작을 기억하세요.",
    "왼쪽부터 동작 순서가 맞는 선택지를 고르고 제출하세요.",
    "동작 순서 선택"
  ],
  "sprint": [
    "문제에 지정된 선수와 마지막 기록을 확인하세요.",
    "문제에서 묻는 거리를 숫자로 계산해 입력하고 제출하세요.",
    "거리(m)"
  ],
  "stepping-stones": [
    "위에서 아래로 빛나는 발판을 기억하세요.",
    "발판 번호를 나온 순서대로 입력하고 제출하세요.",
    "순서 입력"
  ],
  "dance-dance": [
    "종범이가 춘 동작의 순서를 기억하세요.",
    "동작 순서가 같은 선택지를 골라 제출하세요.",
    "동작 순서 선택"
  ],
  "shapes": [
    "도형이 반복되는 규칙을 찾으세요.",
    "물음표에 들어갈 도형을 선택하고 제출하세요.",
    "도형 선택"
  ],
  "picture-puzzle": [
    "조각의 연결 부분을 살펴 원래 그림을 떠올리세요.",
    "위에서 아래로 원래 그림이 되는 번호 순서를 입력하고 제출하세요.",
    "순서 입력"
  ],
  "who-is-it": [
    "모자·배지·소품의 단서를 하나씩 확인하세요.",
    "모든 단서에 맞는 인물을 고르고 제출하세요.",
    "인물 선택"
  ]
};
export function gameUx(id:string){return GAME_UX[id]||['문제를 확인하세요.','답변을 선택하고 제출하세요.','정답 선택'] as const;}
export function inputGuide(id:string,spec?:{length:number;numeric?:boolean;unique?:boolean}){const g=gameUx(id);return spec?.numeric?g[2]+' · 단위 없이 숫자 입력':spec?g[2]+' · '+spec.length+'자리'+(spec.unique?' · 중복 없이':''):g[2]+' · 하나만 선택';}

export type InputSpec={length:number;min:number;max:number;unique?:boolean;numeric?:boolean};
export function validAnswerInput(value:string,spec:InputSpec){if(!value||value.length>spec.length||(!spec.numeric&&value.length!==spec.length)||!/^\d+$/.test(value))return false;if([...value].some(v=>Number(v)<spec.min||Number(v)>spec.max))return false;return !spec.unique||new Set(value).size===value.length;}
export function inputProgress(value:string,spec:InputSpec){return spec.numeric?(value?value+' 입력됨':'숫자를 입력하세요'):value.length+' / '+spec.length+'자리';}
export function answerHint(id:string,value:string,spec?:InputSpec){
 if(!spec||spec.numeric)return inputGuide(id,spec);
 return (spec.unique?'중복 없이':'반복 가능')+' · '+inputProgress(value,spec);
}
export function answerAction(value:string,selected:number|null,spec?:InputSpec){
 if(!spec)return selected===null?'하나를 골라주세요':'정답 제출하기';
 if(validAnswerInput(value,spec))return '정답 제출하기';
 if(spec.numeric)return '숫자를 눌러주세요';
 return value.length<spec.length?(spec.length-value.length)+'자리 더 입력하세요':'입력한 번호를 확인하세요';
}
export function optionText(id:string,value:string){return ['can-can','dance-dance'].includes(id)?value.replaceAll('-',' → '):value;}
export function displaySolution(id:string,value:string){return ['balloon-pop','number-combo'].includes(id)?value.split('').join(' · '):optionText(id,['stepping-stones','picture-puzzle'].includes(id)?value.replaceAll('-',' → '):value);}
