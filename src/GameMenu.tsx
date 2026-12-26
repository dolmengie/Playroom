import {ChevronRight,Eye,Brain,Zap,Search,Headphones,Activity,Image,Layers,Moon,Fish,Phone,Binary,Clock,Target,Music,Wind,Footprints,Shapes,Puzzle,PartyPopper,CakeSlice,CircleDot} from 'lucide-react';
import {BRAIN_GAMES,AVAILABLE_GAMES} from './brainGames';
import type {BrainGameId} from './brainGames';
import {useRef} from 'react';
import type {CSSProperties,ReactNode} from 'react';
const categories=['관찰력','기억력','순발력','추리력','청각','신체'] as const;
const categoryIcons=[Eye,Brain,Zap,Search,Headphones,Activity];
const gameIcons:Record<BrainGameId,typeof Eye>={'rice-thief':CakeSlice,'spot-difference':Image,'missing-card':Layers,'night-visitor':Moon,'balloon-pop':PartyPopper,'count-fish':Fish,'ringtone':Phone,'number-combo':Binary,'clock':Clock,'watermelon-seeds':CircleDot,'target':Target,'xylophone':Music,'fart-count':Wind,'can-can':Music,'sprint':Footprints,'stepping-stones':Footprints,'dance-dance':Activity,'shapes':Shapes,'picture-puzzle':Puzzle,'who-is-it':Search};
const categoriesWithGames=categories.map((name,index)=>({name,Icon:categoryIcons[index],games:AVAILABLE_GAMES.filter(g=>g.category===name)}));
export function GameMenu({category,selectCategory,selectGame,connected,activeGame,detail,busy=false,roundIndex,scoredGames=[]}:{category:string|null;selectCategory:(s:string|null)=>void;selectGame:(id:BrainGameId)=>boolean;connected:boolean;activeGame?:string|null;detail?:ReactNode;busy?:boolean;roundIndex?:number;scoredGames?:string[]}){
 const active=BRAIN_GAMES.find(g=>g.id===activeGame);const chosen=categoriesWithGames.find(c=>c.name===(active?.category??category))??categoriesWithGames[0];
 const pendingUntil=useRef(0);
 const chooseGame=(id:BrainGameId)=>{if(!connected||Date.now()<pendingUntil.current)return;if(selectGame(id))pendingUntil.current=Date.now()+650;};
 return <section className="compact-game-menu split-game-menu" data-menu-level="split" data-menu-detail={!!active} aria-busy={busy} aria-label="게임 선택">
  <nav className="menu-category-panel" aria-label="게임 주제">
   <div className="brain-category-grid">{categoriesWithGames.map(({name,Icon,games})=><button key={name} data-category={name} className="brain-category-card" aria-pressed={chosen.name===name} disabled={!!active&&(!connected||busy)} onClick={()=>{if(active||chosen.name!==name)selectCategory(name);}}><span className="menu-icon"><Icon aria-hidden="true"/></span><span className="menu-text"><strong>{name}</strong><small>{games.filter(g=>g.available).length}개 게임</small></span><ChevronRight className="menu-chevron" aria-hidden="true"/></button>)}</div>
  </nav>
  <section className="menu-games-panel" aria-label={active?active.title+' 게임 준비':chosen.name+' 게임 목록'}>{active&&detail?<div className="menu-game-detail" key={active.id}>{detail}</div>:<>
   <header className="brain-category-heading"><div><span className="festival-menu-kicker">GAME SELECTION</span><h2>{chosen.name} 게임</h2><small className="menu-game-count">총 {chosen.games.length}개 게임</small></div></header>
   <div key={chosen.name} className="brain-game-grid" data-category={chosen.name} data-count={chosen.games.length}>{chosen.games.map((g,i)=>{const Icon=gameIcons[g.id];return <button data-game={g.id} key={g.id} className="brain-game-card available" disabled={!connected||!g.available||scoredGames.includes(g.id)} aria-label={g.title+' · '+g.description} title={g.description} onClick={()=>chooseGame(g.id)} style={{'--card-index':i} as CSSProperties}><span className="menu-icon"><Icon aria-hidden="true"/></span><span className="menu-text"><strong>{g.title}</strong><small>{scoredGames.includes(g.id)?'완료':roundIndex===undefined?'3 ROUND':'ROUND '+(roundIndex+1)}</small></span><ChevronRight className="menu-chevron" aria-hidden="true"/></button>})}</div>
   <div className="festival-menu-footer" role="status">{connected?'도전할 게임을 선택하세요':'연결 복구 중 · 잠시 기다려주세요'}</div></>}
  </section>
 </section>;
}

