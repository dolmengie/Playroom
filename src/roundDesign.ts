import type {BrainGameId} from './brainGames';
export type DirectAnswer={length:number;min:number;max:number;unique?:boolean;numeric?:boolean};
export type SceneData={tokens?:string[];other?:string[];numbers?:number[];motions?:string[];audio?:number[];marks?:number[];references?:number[][];clues?:string[];labels?:string[]};
export type RoundDesign=SceneData&{prompt:string;visual:string;options:string[];answer:number;instruction:string;seconds:number;solution:string};
const make=(r:number,prompt:string,instruction:string,seconds:number,solution:string,distractors:string[],data:SceneData={}):RoundDesign=>{
 const options=[...new Set([solution,...distractors])];if(options.length!==4)throw Error('Invalid choices: '+prompt);
 const at=(r*3+prompt.length)%4;options.splice(0,1);options.splice(at,0,solution);
 return {...data,prompt,instruction,seconds,solution,options,answer:at,visual:''};
};
const count=(r:number,p:string,i:string,t:number,n:number,unit:string,data:SceneData)=>make(r,p,i,t,n+unit,[n-1,n+1,n+2].map(x=>x+unit),data);
const seq=(r:number,p:string,i:string,t:number,a:string[],data:SceneData,sep='-')=>{
 const variants:string[][]=[];for(let k=0;k<a.length-1;k++){const b=[...a];[b[k],b[k+1]]=[b[k+1],b[k]];if(b.join(sep)!==a.join(sep)&&!variants.some(v=>v.join(sep)===b.join(sep)))variants.push(b);}
 for(let k=1;k<a.length;k++){const b=[...a.slice(k),...a.slice(0,k)];if(b.join(sep)!==a.join(sep)&&!variants.some(v=>v.join(sep)===b.join(sep)))variants.push(b);}
 return make(r,p,i,t,a.join(sep),variants.slice(0,3).map(v=>v.join(sep)),data);
};
export const MOTION_NAMES:Record<string,string>={lift:'만세',kick:'발차기',spin:'회전',jump:'점프',wave:'손흔들기',bow:'인사',disco:'춤'};
// Stable, deliberately off-beat timing shared by live, practice and replay.
export function balloonEvents(count:number,order:number[],duration:number){
 const escaped=Array.from({length:count},(_,i)=>i+1).filter(n=>!order.includes(n));
 const events=order.map(n=>({n,kind:'pop' as 'pop'|'fly'}));
 escaped.forEach((n,i)=>events.splice(Math.min(events.length,1+(n+i*3)%Math.max(1,events.length)),0,{n,kind:'fly'}));
 const weights=events.slice(1).map((e,i)=>[.68,1.42,.91,1.23,.76,1.58][(i+order[0])%6]);
 const start=Math.min(1.4,duration*.22),span=Math.max(0,duration-start-1.15),sum=weights.reduce((a,b)=>a+b,0)||1;
 let pos=0;return events.map((e,i)=>{if(i)pos+=weights[i-1];return {...e,at:start+span*pos/sum};});
}
const SHAPES=['🔺','🔵','🟩','⭐','🔴','🟡','🔶','💜','⬢'];
const FISH_TOTAL=[11,24,30], FISH_COUNT=[11,14,18];
function fishTokens(r:number,pick:(a:string[])=>string,arrange:(a:string[])=>string[],amount=FISH_COUNT[r]){
 const kinds=['gold','blue','puffer'],target=r===1?'blue':'puffer';
 return arrange(r===0?Array.from({length:amount},()=>pick(kinds)):[...Array(amount).fill(target),...Array.from({length:FISH_TOTAL[r]-amount},()=>pick(kinds.filter(x=>x!==target)))]);
}
const cards=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const icons=['🍎','🍐','🍋','🍇','🍒','🍓','🍉','🍊','🥝','🍍','🥭','🍑'];
const pattern=(r:number,kind:string):RoundDesign=>{
 const patterns=kind==='ringtone'?[
 [[1],[2],[3],[4]],
 [[3],[5],[6],[7]],
 [[2],[5],[7],[8]]
 ]:[
 [[262,330,392],[262,392,330],[330,262,392],[392,330,262]],
 [[294,349,440,262],[294,440,349,262],[349,294,262,440],[262,349,440,294]],
 [[330,262,392,294,440],[330,392,262,294,440],[330,262,294,392,440],[440,262,392,294,330]]
 ];const refs=patterns[r],answer=[2,0,3][r];const labels=['1번','2번','3번','4번'];return {...make(r,kind==='ringtone'?'문제 벨소리와 같은 번호는?':'문제 실로폰 연주와 같은 번호는?',kind==='ringtone'?'서로 다른 실제 전화벨 4개를 듣고, 마지막 벨소리와 같은 번호를 고르세요.':'실로폰 4개 멜로디의 음 높이와 순서를 듣고, 마지막 연주와 같은 번호를 고르세요.',(kind==='ringtone'?16:[15,18,20][r]),labels[answer],labels.filter((_,i)=>i!==answer),{references:refs,audio:refs[answer]}),options:labels,answer};};
function logic(r:number,night:boolean,target=[2,1,3][r],columns=r===0?[0,1]:r===1?[1,2]:[0,2]):RoundDesign{
 const names=night?['A 손님','B 손님','C 손님','D 손님']:['A 캐릭터','B 캐릭터','C 캐릭터','D 캐릭터'];
 const rows=[['빨강','별','우산'],['파랑','달','우산'],['빨강','달','가방'],['파랑','별','가방']];
 const opposites=[['빨강','파랑'],['별','달'],['우산','가방']];const clues=columns.map((k,i)=>{const exclude=r===2||r===1&&i===1;return ['모자 색','배지','소품'][k]+': '+(exclude?opposites[k].find(v=>v!==rows[target][k])+' 아님':rows[target][k]);});
 return make(r,night?'밤에 다녀간 손님은?':'단서와 일치하는 캐릭터는?','네 후보의 모자·배지·소품을 비교하세요.',[9,7,6][r],names[target],names.filter((_,i)=>i!==target),{tokens:rows.map(x=>x.join('|')),labels:names,clues,marks:columns,other:rows[target]});
}
function build(id:Exclude<BrainGameId,'rice-thief'>,r:number):RoundDesign{
 switch(id){
 case 'spot-difference':{const a=icons.slice(0,[9,12,12][r]),b=[...a];for(const k of [[1,4,6],[0,3,7,10],[1,3,4,8,10,11]][r])b[k]=['🍌','🥥','🍈','🍅'][k%4];return count(r,'두 그림에서 달라진 물건은 몇 개?','그림 1과 그림 2를 비교해 달라진 물건의 개수를 세세요.',[8,6,5][r],a.filter((v,i)=>v!==b[i]).length,'개',{tokens:a,other:b});}
 case 'missing-card':{const a=[[cards[8],cards[2],cards[11],cards[4],cards[0],cards[6]],[cards[9],cards[1],cards[12],cards[5],cards[3],cards[10],cards[7],cards[2],cards[0]],[cards[5],cards[10],cards[1],cards[7],cards[12],cards[3],cards[9],cards[0],cards[8],cards[4],cards[11]]][r],k=[3,5,7][r],solution=a[k];return make(r,'사라진 카드는 무엇인가요?','처음 카드 배열을 기억하세요. 잠시 후 한 장이 가려집니다.',[8,6,5][r],solution,a.filter(x=>x!==solution).slice(Math.max(0,k-2),Math.max(0,k-2)+3),{tokens:a,marks:[k]});}
 case 'night-visitor':return logic(r,true);
 case 'who-is-it':{const outfits=['빨강','파랑','초록','노랑'];const names=['A 캐릭터','B 캐릭터','C 캐릭터','D 캐릭터'];const rows=[['빨강','별','우산'],['파랑','달','가방'],['초록','별','가방'],['노랑','달','우산']];const target=[3,0,2][r];const columns=[0,1,2];const clues=r===0?['모자 색: '+rows[target][0],'배지: '+rows[target][1]]:r===1?['모자 색: '+outfits[1]+' 아님','배지: '+rows[target][1],'소품: '+rows[target][2]]:['모자 색: '+outfits[3]+' 아님','배지: 달 아님','소품: 우산 아님'];return make(r,'단서와 일치하는 캐릭터는?','모자·배지·소품을 비교하고 제외 조건도 확인하세요.',[10,8,6][r],names[target],names.filter((_,i)=>i!==target),{tokens:rows.map(x=>x.join('|')),labels:names,clues,marks:columns,other:rows[target]});}
 case 'balloon-pop':{const count=[6,8,9][r],order=[[4,1,6,3,2],[7,2,5,8,1,6,4],[6,9,2,7,4,1,8,3]][r];return seq(r,'풍선이 터진 번호 순서는?','터지는 순서만 기억하세요. 하늘로 날아간 풍선은 제외하세요.',[9,10,11][r],order.map(String),{numbers:order,marks:[count]},'');}
 case 'count-fish':{const random=roundRandom(19,r),a=fishTokens(r,a=>a[Math.floor(random()*a.length)],a=>shuffle(a,random));const target=['all','blue','puffer'][r];return count(r,['지나간 물고기는 모두 몇 마리?','파란 물고기는 몇 마리?','복어는 몇 마리?'][r],['모든 물고기를 한 번씩 세세요.','파란 물고기만 세세요.','복어만 세세요. 다른 물고기는 빼세요.'][r],[12,13,14][r],a.filter(x=>target==='all'||x===target).length,'마리',{tokens:a});}
 case 'ringtone':return pattern(r,id);
 case 'xylophone':return pattern(r,id);
 case 'number-combo':{const a=['41782','2853917','93617285403'][r].split('');return seq(r,'나타난 숫자의 순서는?','한 자리씩 기억하세요. 같은 숫자도 나온 횟수만큼 누르세요.',[10,10,10][r],a,{tokens:a},'');}
 case 'clock':{const h=[3,8,11][r],m=[25,47,55][r],format=(hour:number,min:number)=>hour+'시 '+min+'분';return make(r,'시계가 가리키는 시간은?',['짧은 바늘은 시, 긴 바늘은 분입니다.','회전하는 시계의 시간을 기억하세요. 마지막 3초에는 멈춥니다.','끝까지 회전하는 시계의 시간을 기억하세요.'][r],[8,6,5][r],format(h,m),[format(h===12?1:h+1,m),format(h,(m+5)%60),format(h,(m+55)%60)],{numbers:[h,m]});}
 case 'watermelon-seeds':{const b=[14,19,23][r],w=[6,8,7][r];return count(r,'검은 수박씨는 몇 개?','흰 씨는 제외하세요. 검은 씨만 세세요.',[8,7,6][r],b,'개',{numbers:[b,w]});}
 case 'target':{const hits=[[10,30,60],[30,60,100,10],[100,30,60,30,10]][r],total=hits.reduce((a,b)=>a+b,0);return make(r,'화살 점수의 합계는?','범례를 참고해 모든 화살의 점수를 더하세요.',[9,7,6][r],total+'점',[total-20,total+10,total+30].map(x=>x+'점'),{numbers:hits});}
 case 'fart-count':{const a=[[75,0,64,82,0,73,68,0,82,77],[80,68,0,90,72,60,0,75,68,77,0,71,82],[70,80,0,68,0,77,80,65,0,84,75,83,0,90,71,88]][r];return count(r,'방귀 소리가 몇 번 났나요?','무음 구간을 제외하고 들린 횟수만 세세요.',[10,12,14][r],a.filter(Boolean).length,'번',{audio:a});}
 case 'can-can':{const a=[['lift','kick','spin'],['wave','jump','bow'],['spin','kick','wave']][r];return seq(r,'왼쪽부터 세 캐릭터가 한 동작은?','왼쪽, 가운데, 오른쪽 캐릭터가 차례로 동작합니다.',[8,6,5][r],a.map(x=>MOTION_NAMES[x]),{motions:a});}
 case 'sprint':{const a=[[32,46,57],[47,63,78],[58,74,89]][r],target=[0,1,2][r],n=r===0?100-a[0]:r===1?200-a[0]-a[1]:a[2]-a[0];return count(r,['1번 선수의 결승선까지 남은 거리는?','1·2번 선수의 남은 거리 합은?','1·3번 선수의 기록 차이는?'][r],['100m에서 1번 선수의 기록을 빼세요.','1번과 2번이 각각 남긴 거리를 더하세요.','3번의 기록에서 1번의 기록을 빼세요.'][r],[10,8,6][r],n,'m',{numbers:a,marks:[target]});}
 case 'stepping-stones':{const a=[[0,2,1,0,2,1],[2,0,3,2,1,3,0,2],[1,3,0,2,4,1,0,3,4]][r],cols=[3,4,5][r];return seq(r,'빛난 발판의 번호 순서는?','위에서 아래로 한 줄에 한 개씩, 빛난 번호를 기억하세요.',[9,8,7][r],a.map(x=>String(x+1)),{numbers:a,marks:[cols]});}
 case 'dance-dance':{const a=[['disco','lift','kick'],['wave','kick','spin','bow','jump'],['lift','spin','wave','kick','bow','disco','jump']][r];return seq(r,'종범이의 춤 동작 순서는?','차례로 펼쳐지는 동작을 기억하세요.',[11,10,9][r],a.map(x=>MOTION_NAMES[x]),{motions:a});}
 case 'shapes':{const cycle=[['🔺','🔵','🟩'],['🔴','🔵','🟩','🟡','⭐','🔶'],['🔺','⭐','🔵','💜','🟩','🟡','⬢','🔴','🔶']][r];const length=cycle.length*2+1,a=Array.from({length},(_,i)=>cycle[i%cycle.length]),solution=cycle[length%cycle.length];return make(r,'물음표에 들어갈 도형은?','반복되는 순서에 집중하세요.',[8,6,5][r],solution,SHAPES.filter(x=>x!==solution).slice(0,3),{tokens:[...a,'?'],other:cycle});}
 case 'picture-puzzle':{const a=[[2,0,3,1],[1,4,3,0,2],[3,5,1,2,0,4]][r];const correct=Array.from({length:a.length},(_,i)=>i).map(x=>String(a.indexOf(x)+1));return seq(r,'원본 그림이 되도록 조각을 배열하면?','위에서 아래로 이어지는 그림 조각 번호를 찾으세요.',11,correct,{numbers:a,marks:[r]});}
 }
}
export const DESIGNED_IDS=['spot-difference','missing-card','night-visitor','balloon-pop','count-fish','ringtone','number-combo','clock','watermelon-seeds','target','xylophone','fart-count','can-can','sprint','stepping-stones','dance-dance','shapes','picture-puzzle','who-is-it'] as const;
export function roundRandom(seed:number,r:number){let x=(seed^Math.imul(r+1,0x9e3779b9))>>>0;return ()=>{x=(x+0x6d2b79f5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffle<T>(a:T[],random:()=>number):T[]{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
export function directAnswer(id:string,d:RoundDesign|undefined):DirectAnswer|undefined{
if(!d)return;
if(id==='balloon-pop')return {length:d.numbers!.length,min:1,max:d.marks![0],unique:true};
if(id==='number-combo')return {length:d.tokens!.length,min:0,max:9};
if(id==='stepping-stones')return {length:d.numbers!.length,min:1,max:d.marks![0]};
if(id==='picture-puzzle')return {length:d.numbers!.length,min:1,max:d.numbers!.length,unique:true};
if(['spot-difference','count-fish','watermelon-seeds','target','fart-count','sprint'].includes(id))return {length:id==='target'||id==='sprint'?3:2,min:0,max:9,numeric:true};
}
function varied(id:string,r:number,d:RoundDesign,seed:number,version?:2):RoundDesign{
const random=roundRandom(seed,r),int=(min:number,max:number)=>min+Math.floor(random()*(max-min+1)),pick=<T,>(a:T[])=>a[int(0,a.length-1)];
const rem=(solution:string,alternatives:string[],data:SceneData)=>make(r,d.prompt,d.instruction,d.seconds,solution,alternatives,data);
const num=(n:number,unit:string,data:SceneData)=>rem(n+unit,[n-1,n+1,n+2].map(x=>x+unit),data);
const sequence=(a:string[],data:SceneData,sep='-')=>seq(r,d.prompt,d.instruction,d.seconds,a,data,sep);
let out=d;
switch(id){
case 'balloon-pop':{const max=d.marks![0],order=shuffle(Array.from({length:max},(_,i)=>i+1),random).slice(0,d.numbers!.length);out=sequence(order.map(String),{numbers:order,marks:[max]},'');break;}
case 'number-combo':{const a=Array.from({length:d.tokens!.length},()=>String(int(0,9)));if(new Set(a).size<4)a.splice(0,4,...(version===2?shuffle('0123456789'.split(''),random).slice(0,4):['3','7','1','8']));out=sequence(a,{tokens:a},'');break;}
case 'stepping-stones':{const max=d.marks![0],a=Array.from({length:d.numbers!.length},()=>int(0,max-1));if(new Set(a).size<2)a[1]=(a[0]+1)%max;out=sequence(a.map(x=>String(x+1)),{numbers:a,marks:[max]});break;}
case 'picture-puzzle':{const a=shuffle(Array.from({length:[4,5,6][r]},(_,i)=>i),random);
 if(version===2){
  const fixed=a.filter((v,i)=>v===i);
  if(r===2){
   // No pre-positioned strip in the final round.
   for(const i of fixed)if(a[i]===i){
    const j=(i+int(1,a.length-1))%a.length;
    [a[i],a[j]]=[a[j],a[i]];
   }
  }else if(fixed.length===a.length)a.push(a.shift()!);
 }
 out=sequence(Array.from({length:a.length},(_,i)=>i).map(x=>String(a.indexOf(x)+1)),{numbers:a,marks:[version===2?int(0,2):r]});break;}
case 'spot-difference':{const pool=[...icons,'🍌','🥥','🍈','🍅'],a=shuffle(pool,random).slice(0,[9,12,12][r]),b=[...a],indices=shuffle(a.map((_,i)=>i),random).slice(0,version===2?int([2,3,5][r],[4,6,7][r]):int([3,4,5][r],[4,5,6][r]));for(const i of indices)b[i]=pick(pool.filter(x=>x!==a[i]));out=num(indices.length,'개',{tokens:a,other:b});break;}
case 'missing-card':{const a=shuffle(cards,random).slice(0,[6,11,13][r]),k=int(0,a.length-1);out=rem(a[k],shuffle(a.filter(x=>x!==a[k]),random).slice(0,3),{tokens:a,marks:[k]});break;}
case 'count-fish':{const a=fishTokens(r,pick,a=>shuffle(a,random),version===2?int([9,12,18][r],[12,16,21][r]):undefined),kind=r===1?'blue':'puffer';out=num(a.filter(x=>r===0||x===kind).length,'마리',{tokens:a});break;}
case 'watermelon-seeds':{const b=int([13,17,21][r],[15,20,25][r]),white=int(4,Math.min(8,30-b));out=num(b,'개',{numbers:[b,white]});break;}
case 'target':{
 const bands=shuffle([10,30,60,100],random);
 if(version===2){
  // At least two scoring rings, at most two arrows on any ring.
  const shots=bands.slice(0,2);
  while(shots.length<d.numbers!.length)shots.push(pick(bands.filter(v=>shots.filter(n=>n===v).length<2)));
  out=num(shots.reduce((a,b)=>a+b,0),'점',{numbers:shuffle(shots,random)});
  break;
 }
 const hits=shuffle([...bands.slice(0,d.numbers!.length),...Array.from({length:Math.max(0,d.numbers!.length-4)},()=>pick(bands))],random);out=num(hits.reduce((a,b)=>a+b,0),'점',{numbers:hits});break;}
case 'fart-count':{const a=Array.from({length:[10,13,16][r]},()=>random()<.26?0:int(60,95));if(a.filter(Boolean).length<2)a.splice(0,2,70,80);out=num(a.filter(Boolean).length,'번',{audio:a});break;}
case 'clock':{const h=int(1,12),step=version===2&&r===0?5:1,m=int(0,60/step-1)*step,fmt=(h:number,m:number)=>h+'시 '+m+'분';out=rem(fmt(h,m),[fmt(h===12?1:h+1,m),fmt(h,(m+step)%60),fmt(h,(m+60-step)%60)],{numbers:[h,m]});break;}
case 'ringtone':case 'xylophone':{const refs=shuffle(d.references!,random),audio=pick(refs),answer=refs.indexOf(audio),labels=['1번','2번','3번','4번'];return {...d,references:refs,audio,options:labels,answer,solution:labels[answer]};}
case 'night-visitor':case 'who-is-it':{
 if(version===2&&id==='night-visitor')d=logic(r,true,int(0,3),shuffle([0,1,2],random).slice(0,2));
 const rows=shuffle(d.tokens!,random),target=d.other!.join('|'),solution=d.labels![rows.indexOf(target)];out=rem(solution,d.labels!.filter(x=>x!==solution),{tokens:rows,labels:d.labels,clues:d.clues,marks:d.marks,other:d.other});break;}
case 'can-can':case 'dance-dance':{const motions=shuffle(Object.keys(MOTION_NAMES),random).slice(0,id==='can-can'?3:[3,5,7][r]);out=sequence(motions.map(x=>MOTION_NAMES[x]),{motions});break;}
case 'sprint':{const a=shuffle(Array.from({length:80},(_,i)=>i+15),random).slice(0,3);
 if(version!==2)a.sort((a,b)=>a-b);
 else if(r===2){
  // Two-digit subtraction with borrowing. Keep runner 2 independent.
  const low=int(1,6),high=int(low+2,9),ones=int(5,9);
  a[0]=low*10+ones;
  a[2]=high*10+int(0,4);
  if(a[1]===a[0]||a[1]===a[2])a[1]=a[0]+1;
 }
 const n=r===0?100-a[0]:r===1?200-a[0]-a[1]:a[2]-a[0];out=num(n,'m',{numbers:a,marks:[r]});break;}
case 'shapes':{const pool=r===0?SHAPES.slice(0,6):SHAPES,cycle=shuffle(pool,random).slice(0,[3,6,9][r]),len=version===2?int(cycle.length*2-1,cycle.length*2+1):cycle.length*2+1,tokens=Array.from({length:len},(_,i)=>cycle[i%cycle.length]),solution=cycle[len%cycle.length];out=rem(solution,shuffle(pool.filter(x=>x!==solution),random).slice(0,3),{tokens:[...tokens,'?'],other:cycle});break;}
}
// Preserve the original correct index for saved games and late submissions.
const options=shuffle(out.options,random),answer=options.indexOf(out.solution);
let alternatives:string[]|undefined;
if(id==='clock'){
 const [h,m]=out.numbers!;
 const step=r===0?(version===2?15:5):1;
 const otherHour=(h-1+(random()<.5?1:11))%12+1;
 const otherMinute=(m+(random()<.5?step:60-step))%60;
 alternatives=[h+'시 '+otherMinute+'분',otherHour+'시 '+m+'분',otherHour+'시 '+otherMinute+'분'];
}
if(id==='dance-dance'&&r>0){
 // Four equally plausible orders. Even parity on three disjoint swaps
 // makes the final round depend on six positions, including the tail.
 const names=out.motions!.map(x=>MOTION_NAMES[x]);
 const slots=shuffle(names.map((_,i)=>i),random);
 alternatives=(r===1?[1,2,3]:[3,5,6]).map(mask=>{
  const row=[...names];
  for(let bit=0;bit<3;bit++)if(mask&(1<<bit)){
   const i=slots[2*bit],j=slots[2*bit+1];
   [row[i],row[j]]=[row[j],row[i]];
  }
  return row.join('-');
 });
}
if(alternatives){
 const rest=shuffle(alternatives,random);
 options.forEach((_,i)=>{if(i!==answer)options[i]=rest.pop()!;});
}
return {...out,options,answer};
}
export function getDesignedRound(id:string,round:number,seed?:number,version?:2):RoundDesign|undefined{if(!DESIGNED_IDS.includes(id as typeof DESIGNED_IDS[number]))return;const r=Math.max(0,Math.min(2,round)),base=build(id as Exclude<BrainGameId,'rice-thief'>,r);return seed===undefined?base:varied(id,r,base,seed,version);}

