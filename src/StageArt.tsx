import {memo,useId} from 'react';
import type {BrainGameId} from './brainGames';

// Only the game ID crosses into the set. No clock, audio slots or answers.
const palettes: Record<BrainGameId,[string,string,string]> = {
 'rice-thief':['#577db3','#ffdfb8','#bad6df'],
 'spot-difference':['#194748','#438572','#16433f'],
 'missing-card':['#0e4642','#277765','#093b39'],
 'night-visitor':['#111e45','#605483','#243555'],
 'balloon-pop':['#56b9df','#fff2ce','#9ab899'],
 'count-fish':['#89e6e1','#319eb6','#15567e'],
 'ringtone':['#134b62','#4baea9','#183c53'],
 'number-combo':['#101c3a','#1d4665','#0d1a37'],
 'clock':['#644032','#ce9260','#483040'],
 'watermelon-seeds':['#6dafa2','#fff4cb','#eead8a'],
 'target':['#6aadcc','#ffe1b3','#86a174'],
 'xylophone':['#492847','#ae5b67','#632b43'],
 'fart-count':['#963445','#f9a555','#692334'],
 'can-can':['#461727','#ac3750','#46182c'],
 'sprint':['#124668','#75bdcd','#27425b'],
 'stepping-stones':['#6eb2b0','#a8ddd1','#2c8594'],
 'dance-dance':['#24144e','#8c549d','#292058'],
 'shapes':['#254165','#386b89','#173657'],
 'picture-puzzle':['#5f4036','#ab7448','#513336'],
 'who-is-it':['#253557','#397986','#112846'],
};
const series=(n:number)=>Array.from({length:n},(_,i)=>i);
const sides=['translate(0 0)','translate(1000 0) scale(-1 1)'];

function Wood({y}:{y:number}){
 return <g><path d={`M0 ${y}H1000V450H0Z`} fill="#603a36" opacity=".53"/>
  {series(14).map(i=><path key={i} d={`M${12+i*75} ${y}L${-210+i*109} 450`} stroke="#271932" opacity=".27" strokeWidth="2"/>)}
  <path d={`M0 ${y}H1000`} stroke="#fbd693" strokeWidth="5"/>
  <path d={`M0 ${y+7}H1000M0 ${y+32}H1000M0 ${y+85}H1000`} stroke="#ffebbe" strokeOpacity=".22" strokeWidth="2"/>
 </g>
}

function Hills({snow=false}:{snow?:boolean}){
 return <>
  <path d="M0 180L85 127 230 218 352 163 464 229 605 152 688 186 794 93 956 201 1000 172V450H0Z" fill={snow?'#8ca4c0':'#80b6a7'} opacity=".63"/>
  <path d="M0 277Q130 157 298 265T620 282Q862 132 1000 227V450H0Z" fill={snow?'#6887a6':'#5c9588'}/>
  <path d="M0 302Q238 246 454 314T1000 275V450H0Z" fill={snow?'#e4f2fc':'#bbce8c'}/>
  {sides.map((t,j)=><g key={j} transform={t}>{[0,1,2,3].map(i=><g key={i} transform={`translate(${35+51*i} ${303-i*4}) scale(${[1.2,.84,.58,.38][i]})`}>
   <path d="M-6 0V-59H6V0" fill="#6c5448"/><path d="M0-162L-34-95H-19L-47-56H-28L-57-18Q0-7 57-18L28-56H47L19-95H34Z" fill={snow?'#2b5f68':'#347668'}/>
   <path d="M0-162L-33-97L-8-106L3-100L14-106L34-96ZM-22-91L-46-56L-11-65L11-59L28-67L47-56L27-86Q0-75-22-91" fill={snow?'#f2fbff':'#73a878'}/>
  </g>)}</g>)}
 </>
}

function Village({glow}:{glow:string}){
 return <>
  <circle cx="800" cy="80" r="124" fill={glow}/><circle className="set-round" cx="800" cy="80" r="37" fill="#fff2c5"/>
  <path d="M0 225Q212 90 488 236T1000 210V450H0Z" fill="#30395f"/>
  {series(13).map(i=>{
   const h=70+(i*43)%114;
   return <g key={i} transform={`translate(${i*82-30} ${364-h})`}>
    <rect width="84" height={h+30} fill={['#202c51','#283657','#394561'][i%3]}/>
    <path d="M-7 0L42-40 91 0Z" fill="#142341" stroke="#9ba7c6" strokeWidth="4"/>
    <path d="M15 23h13v25H15zm34 0h13v25H49z" fill={i%3?'#fbd488':'#8398ba'}/>
   </g>
  })}
  <path d="M0 349Q260 320 530 365T1000 353V450H0Z" fill="#162746"/>
 </>
}

function Aquarium({shine}:{shine:string}){
 return <>
  <g fill={shine} opacity=".58"><path d="M94 0H250L85 450H0V307ZM295 0H330L151 450H98ZM660 0H800L583 450H423ZM865 0H920L770 450H676Z"/></g>
  <path d="M0 12Q50 26 100 12T200 12T300 12T400 12T500 12T600 12T700 12T800 12T900 12T1000 12" stroke="#dffefa" strokeWidth="7" opacity=".53" fill="none"/>
  <path d="M0 372Q132 303 261 394T632 383Q859 294 1000 359V450H0Z" fill="#18647f" opacity=".7"/>
  <path d="M0 398Q91 367 277 413T611 407T1000 372V450H0Z" fill="#143f60"/>
  {sides.map((t,j)=><g key={j} transform={t}>
   {series(7).map(i=><path key={i} d="M0 0Q-23-69 4-115Q13-85 9-54Q3-24 0 0" fill={['#168987','#43b9a0','#1d786d'][i%3]} transform={`translate(${i*22} 438) rotate(${i*17%46-22}) scale(1 ${.6+(6-i)*.19})`}/>)}
   <path d="M96 446Q107 401 88 371M97 410Q126 405 126 357M120 387L145 374M89 375L64 365M91 393L67 385" fill="none" stroke="#e19577" strokeWidth="12" strokeLinecap="round"/>
   <path d="M0 422Q39 399 107 427T258 450H0Z" fill="#0c354e"/>
  </g>)}
 </>
}

function River(){
 return <>
  <path d="M0 50Q195-15 370 40T740 36T1000 15V450H0Z" fill="#258f9b" opacity=".36"/>
  {series(12).map(i=><path key={i} d={`M0 ${i*41}q80 -22 161 0t163 0t162 0t162 0t162 0t190 0`} stroke="#d6ffff" opacity=".32" strokeWidth={i%3?2:5} fill="none"/>)}
  {sides.map((t,j)=><g key={j} transform={t}>
   <path d="M0 0H94Q164 61 72 157T103 362L152 450H0Z" fill="#226b6a"/>
   <path d="M0 0H91Q128 73 45 169T85 370L98 450H0Z" fill="#4b875c"/>
   {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${40+i%2*21} ${i*115}) rotate(${i*43})`}>
    <path d="M0 0Q-78-3-93-53Q-33-63 0 0Q16-67 61-84Q71-29 0 0Q71-16 81 25Q46 44 0 0" fill={i%2?'#91c667':'#75b879'}/>
    <path d="M-87-49L0 0L56-75M0 0L72 23" fill="none" stroke="#d2df8a" strokeWidth="3"/>
   </g>)}
  </g>)}
 </>
}

function Theatre({id,shine,glow}:{id:string;shine:string;glow:string}){
 const dance=id==='dance-dance',phone=id==='ringtone',music=id==='xylophone',quiz=id==='who-is-it';
 const velvet=!dance&&!phone&&!music&&!quiz;
 return <>
  {sides.map((t,j)=><g key={j} transform={t}>
   {velvet&&<g>
    <path d="M0 0H284Q232 144 95 258Q148 354 140 450H0Z" fill="#731935"/>
    <path d="M51 0Q63 145 26 259Q73 351 55 450M127 0Q126 128 52 260Q111 362 94 450M207 0Q177 158 79 260Q147 370 131 450" stroke="#c2374a" strokeWidth="27" fill="none"/>
    <path d="M283 0Q226 158 95 258L0 274M98 270L0 289" fill="none" stroke="#ffd385" strokeWidth="7"/>
    <path d="M88 267Q124 273 120 309L106 335H138L124 309" fill="#fcc768" stroke="#ffdf8f" strokeWidth="4"/>
   </g>}
   {music&&series(8).map(i=><g key={i} transform={`translate(${i*30-4} ${12+i%5*36})`}>
    <rect width="24" height="327" rx="10" fill={['#e5a054','#d56e53','#c24d68','#836293'][i%4]}/>
    <path d="M6 10V306" stroke="#ffefba" strokeWidth="3" opacity=".62"/>
   </g>)}
   {phone&&<g className="set-round"><g transform="translate(104 193)">
    <rect x="-94" y="-167" width="188" height="323" rx="42" fill="#183550" stroke="#70cdce" strokeWidth="7"/>
    {[-88,52].map((cy,i)=><g key={cy} transform={`translate(0 ${cy}) scale(${i?1:.62})`}>
     <circle r="79" fill="#122139" stroke="#eda954" strokeWidth="5"/><circle r="61" fill="#406078" stroke="#1c3a55" strokeWidth="11"/><circle r="28" fill="#13263e" stroke="#7eb3ba" strokeWidth="6"/>
    </g>)}
   </g></g>}
   {(dance||quiz)&&series(8).map(i=><path key={i} d={`M${i*30+9} 0V335`} stroke={i%2?'#f681d4':'#71f1fd'} opacity={.46-i*.045} strokeWidth={i%3?4:10}/>)}
   <path className="set-beam" d="M160 0H218L587 350H242Z" fill={shine} opacity=".34"/>
  </g>)}
  <ellipse cx="500" cy="217" rx="350" ry="270" fill={glow} opacity=".68"/>
  {dance||quiz?<g>
   <path d="M0 324H1000V450H0Z" fill="#171536" opacity=".7"/>
   <path d="M0 324H1000M0 348H1000M0 387H1000M0 443H1000" stroke="#92d4ff" strokeWidth="3" opacity=".5"/>
   {series(13).map(i=><path key={i} d={`M${302+i*33} 325L${-102+i*100} 450`} stroke="#f598e6" strokeWidth="2" opacity=".45"/>)}
  </g>:<Wood y={322}/>}
  <ellipse cx="500" cy={id==='can-can'?391:371} rx={id==='can-can'?492:289} ry="56" fill={glow} opacity=".65"/>
  <g className="set-bulbs">{series(18).map(i=><g key={i} transform={`translate(${i*58+7} 10)`}>
   <circle r="26" fill={glow}/><circle r="5" fill="#fff5cd"/>
  </g>)}</g>
 </>
}

function Instrument({clock,prefix}:{clock:boolean;prefix:string}){
 if(!clock)return <>
  {sides.map((t,j)=><g key={j} transform={t}>
   {series(5).map(i=><path key={i} d={`M0 ${70+i*80}H${80+i%2*108}l64 -55h66`} fill="none" stroke="#70d7ee" strokeWidth="4" opacity=".33"/>)}
   <path d="M22 159L86 225 22 291M72 159L136 225 72 291" fill="none" stroke="#87e2ed" strokeWidth="9" opacity=".55"/>
  </g>)}
  <g className="set-readout"><ellipse cx="500" cy="202" rx="254" ry="174" fill="#10213e" stroke="#367b99" strokeWidth="7"/>
  <ellipse cx="500" cy="202" rx="239" ry="162" fill="none" stroke="#69d2dc" strokeWidth="3" strokeDasharray="3 12"/></g>
 </>;
 return <>
  <defs><g id={prefix+'gear'}>
   <circle r="98" strokeWidth="21"/><circle r="32" strokeWidth="14"/>
   {series(16).map(i=><path d="M0-96V-122" strokeWidth="20" transform={'rotate('+i*22.5+')'} key={i}/>)}
   {series(6).map(i=><path d="M0-29V-91" strokeWidth="13" transform={'rotate('+i*60+')'} key={i}/>)}
  </g></defs>
  {sides.map((t,j)=><g key={j} transform={t} stroke="#f4c17a" opacity=".5" fill="none">
   <g transform="translate(49 48) scale(1.4)"><g className="set-round"><use href={'#'+prefix+'gear'}/></g></g>
   <g transform="translate(194 241) scale(.75)"><g className="set-round"><use href={'#'+prefix+'gear'}/></g></g>
   <g transform="translate(58 397) scale(1.1)"><g className="set-round"><use href={'#'+prefix+'gear'}/></g></g>
  </g>)}
  <rect x="11" y="11" width="978" height="428" rx="26" fill="none" stroke="#ffdb97" strokeWidth="3"/>
 </>
}

function Landscape({id,glow}:{id:string;glow:string}){
 const winter=id==='rice-thief',festival=id==='balloon-pop',target=id==='target';
 return <>
  <ellipse cx="650" cy="122" rx="350" ry="230" fill={glow}/>
  <path d="M0 79Q39 52 74 71Q107 15 183 55Q228 50 266 79ZM692 116Q747 76 793 96Q824 39 897 77Q976 69 1000 116Z" fill="#fffdf4" opacity=".7"/>
  <Hills snow={winter}/>
  {winter&&<>
   <Wood y={304}/>
   {sides.map((t,j)=><g key={j} transform={t}>
    <path d="M0 0H274Q184 40 0 63Z" fill="#513944"/><path d="M0 57Q172 43 274 0" fill="none" stroke="#b87049" strokeWidth="9"/>
    {[64,166].map((x,i)=><g key={i} transform={`translate(${x} ${i?69:106})`}>
     <path d="M0-71V0" stroke="#572e37" strokeWidth="5"/><g className="set-round"><rect x="-15" y="-37" width="30" height="74" rx="5" fill="#603337"/>
     <rect x="-29" y="-29" width="58" height="58" rx="22" fill="#d9423a" stroke="#ffbb62" strokeWidth="4"/>
     <path d="M-9-27Q-20 0-9 27M9-27Q20 0 9 27" stroke="#ffad51" fill="none" strokeWidth="4"/></g>
    </g>)}
   </g>)}
  </>}
  {festival&&<>
   <path d="M0 8Q500 112 1000 8" stroke="#fffdf1" strokeWidth="4" fill="none"/>
   {series(19).map(i=><path key={i} d="M-22 0H22L0 38Z" transform={`translate(${31+i*52} ${60-((i-9)**2)*.56}) rotate(${(9-i)*1.25})`} fill={['#ef7560','#f9cf59','#318f99','#fbf8da'][i%4]}/>)}
   {sides.map((t,j)=><g key={j} transform={t}><path d="M0 450V371L98 289 220 371V450" fill="#fff3ca"/><path d="M98 289L53 371V450H17V371ZM98 289L139 371V450H174V371Z" fill="#ef8071"/><path d="M0 374H218" stroke="#d68a4d" strokeWidth="9"/></g>)}
  </>}
  {target&&sides.map((t,j)=><g key={j} transform={t}><path d="M0 0H119V155L61 119 0 155Z" fill="#a43a35"/><path d="M10 0V136L61 104 109 136V0" stroke="#f9cd6a" fill="none" strokeWidth="5"/><path d="M0 400L283 365M0 352L283 331M42 310V450M164 302V412M265 305V393" stroke="#9a6041" strokeWidth="14"/></g>)}
  {id==='watermelon-seeds'&&<><path d="M0 259L1000 260V450H0Z" fill="#fff2d4"/><g stroke="#e78777" strokeWidth="48" opacity=".53">
   <path d="M0 284H1000M0 380H1000"/>{series(12).map(i=><path key={i} d={`M${i*91} 258V450`}/>)}
  </g></>}
 </>
}

function Worktop({id}:{id:string}){
 const drafting=id==='shapes',puzzle=id==='picture-puzzle',market=id==='spot-difference';
 return <>
  {drafting&&<g stroke="#b3f4ff" strokeWidth="1" opacity=".18">
   {series(26).map(i=><path key={i} d={`M${i*40} 0V450M0 ${i*40}H1000`}/>)}
  </g>}
  {puzzle&&series(9).map(i=><path key={i} d={`M0 ${i*50}q120 23 274 1t372 0t372 0`} stroke="#48252c" strokeOpacity=".48" fill="none" strokeWidth="6"/>)}
  <rect x="14" y="13" width="972" height="424" rx="30" fill="none" stroke={drafting?'#94cfe8':'#dbb475'} strokeWidth="3"/>
  <rect x="22" y="21" width="956" height="408" rx="23" fill="none" stroke="#fff2c8" strokeWidth="2" strokeDasharray={puzzle?'9 5':'2 7'} opacity=".65"/>
  {market&&series(16).map(i=><path key={i} d="M0 0H63V27Q31 57 0 27Z" transform={'translate('+i*62.5+' 0)'} fill={i%2?'#f7dfa7':'#d25149'}/>)}
 </>
}

function Stadium(){
 return <>
  <path d="M0 0H1000V51Q500 104 0 51Z" fill="#14304c"/>
  {series(28).map(i=><path key={i} d={`M${i*37} 0v${46+i%3*6}`} stroke={['#72acbe','#eaa454','#55899d'][i%3]} strokeWidth="19" strokeDasharray="6 4"/>)}
  <path d="M0 47Q500 98 1000 47" stroke="#fff3bc" strokeWidth="6" fill="none"/>
  <path d="M0 379H1000V450H0Z" fill="#1e5263"/>
 </>
}

export const StageArt=memo(function StageArt({id:game}:{id:string}){
 const id=Object.hasOwn(palettes,game)?game as BrainGameId:'rice-thief';
 const prefix='set-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const [top,mid,bottom]=palettes[id];
 const glow='url(#'+prefix+'glow)',shine='url(#'+prefix+'shine)';
 const illustration=()=>{
  switch(id){
   case 'rice-thief':case 'watermelon-seeds':case 'balloon-pop':case 'target':return <Landscape id={id} glow={glow}/>;
   case 'count-fish':return <Aquarium shine={shine}/>;
   case 'stepping-stones':return <River/>;
   case 'night-visitor':return <Village glow={glow}/>;
   case 'sprint':return <Stadium/>;
   case 'clock':case 'number-combo':return <Instrument clock={id==='clock'} prefix={prefix}/>;
   case 'shapes':case 'missing-card':case 'spot-difference':case 'picture-puzzle':return <Worktop id={id}/>;
   default:return <Theatre id={id} glow={glow} shine={shine}/>;
  }
 };
 return <div aria-hidden="true" className="jb-backdrop stage-art" data-set={id}>
  <svg viewBox="0 0 1000 450" preserveAspectRatio="none" focusable="false">
   <defs>
    <linearGradient id={prefix+'sky'} x2="0" y2="1"><stop stopColor={top}/><stop offset=".52" stopColor={mid}/><stop offset="1" stopColor={bottom}/></linearGradient>
    <linearGradient id={prefix+'shine'} x2="0" y2="1"><stop stopColor="#fffee1"/><stop offset="1" stopColor="#fffff4" stopOpacity=".04"/></linearGradient>
    <radialGradient id={prefix+'glow'}><stop stopColor="#fffde5"/><stop offset=".35" stopColor="#ffe3a3" stopOpacity=".68"/><stop offset="1" stopColor="#fff6db" stopOpacity="0"/></radialGradient>
   </defs>
   <path d="M0 0H1000V450H0Z" fill={'url(#'+prefix+'sky)'}/>
   {illustration()}
  </svg>
 </div>
});
