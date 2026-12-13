import type {SceneData} from './roundDesign';
export type Tutorial={question:string;action:string;answer:string;scene?:SceneData;duration:number;audio?:boolean};
export const tutorials:Record<string,Tutorial>={
 'rice-thief':{question:'떡을 먹은 사람은 마지막에 몇 번일까요?',action:'떡을 먹는 사람을 보고, 자리를 바꿔도 끝까지 따라가세요.',answer:'3번',duration:7},
 'spot-difference':{question:'두 그림에서 달라진 물건은 몇 개?',action:'같은 위치의 과일을 비교하고 개수를 입력하세요.',answer:'1개',scene:{tokens:['🍎','🍐','🍇','🍊','🍋','🍓'],other:['🍎','🍐','🍇','🍌','🍋','🍓']},duration:4},
 'missing-card':{question:'뒤집힌 카드는 무엇이었을까요?',action:'먼저 카드를 기억하고 뒤집힌 카드의 값을 고르세요.',answer:'7',scene:{tokens:['A','7','K','3'],marks:[1]},duration:4},
 'night-visitor':{question:'빨강 모자와 별 배지의 손님은?',action:'단서를 하나씩 확인하고 해당 인물을 선택하세요.',answer:'A 캐릭터',scene:{tokens:['빨강|별|우산','파랑|달|가방','초록|달|우산','노랑|별|가방'],labels:['A 캐릭터','B 캐릭터','C 캐릭터','D 캐릭터'],clues:['모자 색: 빨강','배지: 별']},duration:4},
 'balloon-pop':{question:'터진 풍선 번호의 순서는?',action:'터지는 번호를 순서대로 기억해서 그대로 입력하세요.',answer:'2 → 1 → 3',scene:{numbers:[2,1,3],marks:[6]},duration:6},
 'count-fish':{question:'지나간 물고기는 모두 몇 마리?',action:'화면에 들어오는 물고기를 한 마리씩 세세요.',answer:'3마리',scene:{tokens:['gold','blue','puffer']},duration:6},
 'ringtone':{question:'문제 음원과 같은 번호는?',action:'예시 1~4번을 듣고 문제와 같은 벨소리를 고르세요.',answer:'2번',scene:{references:[[784,523],[523,784],[880,440],[660,880]],audio:[523,784]},duration:6,audio:true},
 'number-combo':{question:'나타난 숫자의 순서는?',action:'한 자리씩 보여주는 숫자를 기억해 그대로 입력하세요.',answer:'4 → 1 → 7',scene:{tokens:['4','1','7']},duration:4.5},
 'clock':{question:'시계가 가리키는 시간은?',action:'짧은 바늘은 시, 긴 바늘은 분입니다.',answer:'3시 15분',scene:{numbers:[3,15]},duration:4},
 'watermelon-seeds':{question:'검은 수박씨는 몇 개?',action:'흰 씨는 제외하고 검은 씨만 세세요.',answer:'4개',scene:{numbers:[4,2]},duration:4},
 'target':{question:'화살 점수의 합계는?',action:'과녁 색상별 점수를 확인하고 모두 더하세요.',answer:'40점 (10+30)',scene:{numbers:[10,30]},duration:4},
 'xylophone':{question:'문제 연주와 같은 번호는?',action:'비교 연주를 듣고 같은 멜로디의 번호를 고르세요.',answer:'2번',scene:{references:[[262,330],[330,392],[392,262],[262,392]],audio:[330,392]},duration:6,audio:true},
 'fart-count':{question:'효과음은 몇 번 들렸나요?',action:'무음 구간은 제외하고 실제로 난 소리만 세세요.',answer:'2번',scene:{audio:[75,0,80]},duration:4,audio:true},
 'can-can':{question:'왼쪽부터 세 사람의 동작은?',action:'각 사람의 동작을 왼쪽부터 기억하고 순서를 고르세요.',answer:'만세 → 발차기 → 회전',scene:{motions:['lift','kick','spin']},duration:6},
 'sprint':{question:'1번 선수의 남은 거리는?',action:'100m에서 선수의 마지막 기록을 빼세요.',answer:'60m (100−40)',scene:{numbers:[40,60,80]},duration:5},
 'stepping-stones':{question:'빛난 발판 번호의 순서는?',action:'위에서 아래로 한 줄씩 나타나는 번호를 기억하세요.',answer:'1 → 3 → 2',scene:{numbers:[0,2,1],marks:[3]},duration:5},
 'dance-dance':{question:'춤 동작의 순서는?',action:'종범이의 동작을 보고 나타난 순서를 기억하세요.',answer:'만세 → 점프',scene:{motions:['lift','jump']},duration:5},
 'shapes':{question:'물음표에 들어갈 도형은?',action:'반복되는 도형의 순서를 찾아 다음 도형을 고르세요.',answer:'삼각형',scene:{tokens:['🔺','🔵','🔺','🔵','?'],other:['🔺','🔵']},duration:4},
 'picture-puzzle':{question:'원래 그림이 되도록 번호를 배열하면?',action:'조각의 이어지는 부분을 찾아 위에서 아래로 배열하세요.',answer:'2 → 1 → 4 → 3',scene:{numbers:[1,0,3,2],marks:[0]},duration:4},
 'who-is-it':{question:'파랑 모자와 달 배지의 인물은?',action:'모자·배지·소품의 조건을 비교해 인물을 고르세요.',answer:'B 캐릭터',scene:{tokens:['빨강|별|우산','파랑|달|가방','초록|별|가방','노랑|달|우산'],labels:['A 캐릭터','B 캐릭터','C 캐릭터','D 캐릭터'],clues:['모자 색: 파랑','배지: 달']},duration:4}
};
