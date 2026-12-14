import {useEffect,useRef,useState} from 'react';
import {Character,Portrait} from './Character';
import {OPENING_MS} from './IntroChoreography';
import {HeroObjectCinema} from './HeroObjectCinema';
import {HeroAtmosphere} from './HeroAtmosphere';
import {cameraAt,propAt,crownAt,shotAt,beatAt,ease,mix,EDIT_RATE,GAME_ART,titleAt,gameCueAt,gestureAt,burstAt,tensionAt,BURST_AT,entranceAt,theatreAt} from './HeroBlocking';
import type {Shot} from './HeroBlocking';
import {HeroTheatre} from './HeroTheatre';
import './hero-opening.css';

const names=['떡 먹은 종범이','없는 카드 찾기','시계 문제','과녁 문제','실로폰 음 맞히기'];
const shortNames=['떡 찾기','카드','시계','과녁','실로폰'];
const challenges=['누가 떡을 먹었을까?','사라진 카드를 기억하라','시침과 분침을 읽어라','과녁 점수를 합산하라','같은 멜로디를 찾아라'];
const gameColors=['#ffc16d','#76dfff','#f4e477','#ff8e92','#bca5ff'];
const gameTags=['관찰력','기억력','추리력','순발력','청각'];
const seed=(i:number)=>{const n=Math.sin(i*127.1+31.7)*43758.5453;return n-Math.floor(n);};
function GameArt({index,prefix='hero-object'}:{index:number;prefix?:string}){
 const id=prefix+'-'+index;
 return <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id={id+'g'} x1="0" x2=".85" y2="1"><stop stopColor="#fff7cf"/><stop offset=".3" stopColor="#e8b857"/><stop offset=".67" stopColor="#aa5b25"/><stop offset="1" stopColor="#fff1ae"/></linearGradient><linearGradient id={id+'b'} x2=".65" y2="1"><stop stopColor="#78d9ff"/><stop offset=".45" stopColor="#2678b9"/><stop offset="1" stopColor="#102b58"/></linearGradient><linearGradient id={id+'r'} x2=".7" y2="1"><stop stopColor="#ffbba3"/><stop offset=".4" stopColor="#f36b56"/><stop offset="1" stopColor="#832749"/></linearGradient></defs>
 {index===0?<g stroke="#5f392c" strokeWidth="3"><ellipse cx="60" cy="84" rx="49" ry="16" fill={'url(#'+id+'g)'}/><path d="M19 77Q27 65 45 68L87 68Q101 70 101 80Q98 94 62 94Q26 93 19 77" fill="#b8753e"/>{[0,1,2].map((k)=><g key={k} transform={'translate('+(27+k*22)+' '+(57-k%2*13)+') rotate('+(-13+k*11)+')'}><g className={k===1?'hero-action-rice':undefined}><rect width="28" height="29" rx="11" fill="#fff2da"/><path d="M5 8Q14 2 23 8" fill="none" stroke="#fff" strokeWidth="4"/></g></g>)}<path d="M13 81Q60 100 107 81" fill="none" stroke="#f9dd8a"/></g>:
 index===1?<g stroke="#523860" strokeWidth="2.5"><g className="hero-action-card"><rect x="25" y="15" width="58" height="85" rx="8" fill={'url(#'+id+'b)'} transform="rotate(-19 54 58)"/></g><rect x="37" y="17" width="58" height="85" rx="8" fill="#fff4da" transform="rotate(11 66 59)"/><path d="M66 76C21 45 55 25 66 48C85 23 111 50 66 76Z" fill={'url(#'+id+'r)'}/><text x="45" y="36" fill="#9b3344" stroke="none" fontSize="17" fontWeight="900">A</text></g>:
 index===2?<g stroke="#4e3456" strokeWidth="3"><path d="M29 95L21 110M91 95L99 110" stroke={'url(#'+id+'g)'} strokeWidth="9"/><circle cx="60" cy="65" r="43" fill={'url(#'+id+'g)'}/><circle cx="60" cy="65" r="35" fill="#fff5db"/>{Array.from({length:12},(_,k)=><path key={k} d="M60 33V39" transform={'rotate('+(k*30)+' 60 65)'} stroke="#25344b" strokeWidth="2"/>)}<path className="hero-action-clock" d="M60 44V66L83 77" fill="none" stroke="#294363" strokeWidth="5" strokeLinecap="round"/><circle cx="60" cy="65" r="5" fill="#dc625a"/><ellipse cx="28" cy="22" rx="16" ry="11" fill={'url(#'+id+'g)'} transform="rotate(-30 28 22)"/><ellipse cx="92" cy="22" rx="16" ry="11" fill={'url(#'+id+'g)'} transform="rotate(30 92 22)"/></g>:
 index===3?<g><path d="M60 89Q79 98 56 112" fill="none" stroke="#ffe0a0" strokeWidth="3"/><path d="M55 83L65 83L70 93H50Z" fill="#ca4552"/><g className="hero-action-balloon"><ellipse cx="60" cy="49" rx="38" ry="45" fill={'url(#'+id+'r)'} stroke="#542a55" strokeWidth="3"/><path d="M35 42Q35 17 55 15" fill="none" stroke="#ffe9e2" strokeWidth="8" strokeLinecap="round" opacity=".78"/></g></g>:
 index===4?<g stroke="#51374f" strokeWidth="2.5"><circle cx="49" cy="49" r="37" fill={'url(#'+id+'g)'}/>{[31,24,17,10].map((r,k)=><circle key={r} cx="49" cy="49" r={r} fill={k%2?'#fff1d5':'#df5d62'}/>)}<g className="hero-action-arrow"><path d="M49 49L93 10" stroke="#f7d78a" strokeWidth="7"/><path d="M76 13L99 5L92 28Z" fill={'url(#'+id+'b)'}/></g><path d="M50 83L94 108" stroke="#715035" strokeWidth="8"/></g>:
 <g stroke="#49355b" strokeWidth="2.5"><rect x="10" y="47" width="100" height="44" rx="10" fill={'url(#'+id+'g)'} transform="rotate(-12 60 69)"/>{[0,1,2,3,4].map((k)=><rect key={k} x={18+k*17} y={28+k*5} width="14" height={61-k*7} rx="5" fill={['#e86469','#f1ac58','#f3df85','#55c8ba','#5f9fef'][k]} transform="rotate(-12 60 60)"/>)}<g className="hero-action-mallet"><path d="M77 95L106 12" stroke="#fff0ba" strokeWidth="6" strokeLinecap="round"/><circle cx="107" cy="12" r="9" fill={'url(#'+id+'r)'}/></g></g>}
 </svg>;
}
function Arena(){
 return <svg className="hero-arena" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="ha-sky" x2="0" y2="1"><stop stopColor="#070a1d"/><stop offset=".55" stopColor="#193458"/><stop offset="1" stopColor="#0b142c"/></linearGradient><radialGradient id="ha-sun"><stop stopColor="#fff3c2" stopOpacity=".92"/><stop offset=".26" stopColor="#e6a955" stopOpacity=".45"/><stop offset="1" stopColor="#d9a651" stopOpacity="0"/></radialGradient><linearGradient id="ha-stone" x2=".85" y2="1"><stop stopColor="#2a4467"/><stop offset=".42" stopColor="#131f3b"/><stop offset="1" stopColor="#060b1b"/></linearGradient><linearGradient id="ha-gold" x2="0" y2="1"><stop stopColor="#ffe4a0"/><stop offset=".45" stopColor="#a56d37"/><stop offset="1" stopColor="#332845"/></linearGradient></defs>
 <rect width="1600" height="900" fill="url(#ha-sky)"/><circle cx="800" cy="355" r="470" fill="url(#ha-sun)"/>
 {Array.from({length:10},(_,i)=><g key={i} opacity={.2+i*.027}><path d={'M'+(i*180-140)+' 470L'+(i*180-100)+' 250L'+(i*180-57)+' 250L'+(i*180-22)+' 470Z'} fill="#203a60" stroke="#567c9e" strokeWidth="2"/></g>)}
 <path d="M0 580V238L210 130L390 215V580M1600 580V238L1390 130L1210 215V580" fill="#101d35" stroke="#54748e" strokeWidth="3"/>
 {[-1,1].map(s=><g key={s} transform={s===1?'translate(1600 0) scale(-1 1)':undefined}><path d="M0 152L215 62L395 171V210L215 120L0 205Z" fill="url(#ha-gold)" stroke="#f5cd83" strokeWidth="2"/>{[24,150,276].map((x,i)=><g key={x}><path d={'M'+x+' '+(184-i%2*22)+'L'+(x+52)+' '+(165+i*12)+'V590H'+x+'Z'} fill="url(#ha-stone)" stroke="#6b839d" strokeWidth="2"/><path d={'M'+(x+6)+' 214V549'} stroke="#d0a96e" strokeWidth="3" opacity=".7"/></g>)}</g>)}
 <path d="M410 540V265Q800 -105 1190 265V540" fill="none" stroke="#0a1228" strokeWidth="60"/><path d="M410 540V265Q800 -105 1190 265V540" fill="none" stroke="url(#ha-gold)" strokeWidth="9"/><path d="M450 540V280Q800 -52 1150 280V540" fill="none" stroke="#7398b5" strokeWidth="3" opacity=".7"/>
 <path d="M0 580L800 490L1600 580V900H0Z" fill="#111d35"/>
 </svg>;
}
export function HeroOpening({getAudioTime,finish,voiceEnabled,voiceVolume,duckVoice}:{getAudioTime:()=>number|null;finish:()=>void;voiceEnabled:boolean;voiceVolume:number;duckVoice:(on:boolean)=>void}){
 const root=useRef<HTMLDivElement>(null),actor=useRef<HTMLDivElement>(null),world=useRef<HTMLDivElement>(null),props=useRef<(HTMLDivElement|null)[]>([]),fx=useRef<HTMLDivElement>(null),shadow=useRef<HTMLDivElement>(null),trails=useRef<SVGSVGElement>(null);
 const filmTime=useRef(0);const getFilmTime=useRef(()=>filmTime.current).current;
 const callbacks=useRef({getAudioTime,finish,voiceEnabled,voiceVolume,duckVoice});callbacks.current={getAudioTime,finish,voiceEnabled,voiceVolume,duckVoice};
 const [shot,setShot]=useState<Shot>('arrival');
 useEffect(()=>{const el=root.current,a=actor.current,w=world.current,e=fx.current;if(!el||!a||!w||!e)return;
 // Voice is already mixed into the soundtrack at the title cue.
 let raf=0,ended=false,prev:Shot='arrival',last=0;const start=performance.now(),duration=OPENING_MS/1000;
 let envelope:number[]=[];let disposed=false;void fetch('/audio/bgm/intro-cues.json').then(r=>r.ok?r.json():null).then(v=>{if(!disposed&&Array.isArray(v?.energy))envelope=v.energy;}).catch(()=>{});
 const render=(now:number)=>{if(ended)return;const wall=(now-start)/1000,media=callbacks.current.getAudioTime();const actual=Math.max(last,Math.min(duration,media===null?wall:media));last=actual;const t=actual*EDIT_RATE;filmTime.current=t;
 if(actual>=duration-.035||wall>30){ended=true;callbacks.current.finish();return;}
 const s=shotAt(t);if(s!==prev){prev=s;setShot(s);}
 const W=el.clientWidth,H=el.clientHeight,U=Math.min(W,H);if(W<2||H<2){raf=requestAnimationFrame(render);return;}
 const amp=envelope[Math.floor(actual*20)]??.45,c=cameraAt(t,W,H),crown=crownAt(t,W,H),title=titleAt(t),blast=burstAt(t),out=Math.max(title.lead,ease((t-BURST_AT)/.20)),charge=ease((t-15.25)/3.65),hit=title.hit;
 const actorH=c.height,g=gestureAt(t),entrance=entranceAt(t);el.dataset.beat=beatAt(t);el.dataset.hostGesture=g.finish>.35?(t<17.1?'focus':'gather'):g.lift>.35?'lift':g.aims.some(x=>x>.35)?'present':'rest';el.style.setProperty('--door',String(entrance.door));el.dataset.entranceWalk=entrance.walk.toFixed(3);el.dataset.entranceLight=entrance.frontLight.toFixed(3);el.style.setProperty('--surge',String(ease((t-14.2)/.45)*(1-ease((t-15.75)/.65))));el.style.setProperty('--finale',String(ease((t-21.65)/.5)*(1-ease((t-23.7)/.3))));const dt=t-20.2;el.style.setProperty('--logo-scale',String(title.scale));el.style.setProperty('--host-title',String(title.lead));el.style.setProperty('--main-title',String(title.main));el.style.setProperty('--logo-sweep',String(ease((dt-.32)/1.15)));
 a.style.width=actorH*184/249+'px';a.style.height=actorH+'px';a.style.transform='translate3d('+c.x+'px,'+c.centerY+'px,0) translate(-50%,-50%) rotate('+c.roll*.35+'deg)';a.style.opacity=String((1-out)*entrance.visible);const stage=theatreAt(t,W,H),occlusion=Math.max(0,(actorH*184/249-stage.revealWidth)/2);a.style.clipPath=occlusion>.01?'inset(-15% '+occlusion+'px -10% '+occlusion+'px)':'none';
 a.style.filter='brightness('+(mix(.26,1.01,entrance.frontLight)+.16*ease((t-17.1)/1.6)*(1-out))+') contrast(1.09) saturate(.88) drop-shadow(-2px 0 1px #e7c17d88) drop-shadow(3px 0 3px #76bdff66) drop-shadow(0 2px 2px #05081c66)';
 if(shadow.current){const sh=shadow.current;const rot=c.roll*.35*Math.PI/180,footOffset=(214-100.5)/249*actorH,shoeX=c.x-Math.sin(rot)*footOffset,shoeY=c.centerY+Math.cos(rot)*footOffset;sh.style.width=actorH*.25+'px';sh.style.height=actorH*.040+'px';sh.style.transform='translate3d('+shoeX+'px,'+shoeY+'px,0) translate(-50%,-50%)';sh.style.opacity=String(.92*entrance.visible*(1-out)*(1-ease((actorH/U-1)/.4)));}
 w.style.transform='translate3d('+c.pan+'px,'+((c.bg-1)*H*.09)+'px,0) scale('+c.bg+') rotate('+(-c.roll)+'deg)';
 el.style.setProperty('--power',String(ease((t-12)/1.4)*(1-ease((t-17.1)/1.7))*.65*(1-out)));el.style.setProperty('--charge',String(charge*(1-out)));el.style.setProperty('--hit',String(hit));el.style.setProperty('--reveal',String(title.lead));el.style.setProperty('--fusion-flash',String(blast.flash));el.style.setProperty('--fusion-spread',String(blast.spread));el.style.setProperty('--fusion-afterglow',String(blast.afterglow));el.dataset.fusionFlash=blast.flash.toFixed(3);el.dataset.strain=tensionAt(t).toFixed(3);el.style.setProperty('--light',String(.25+amp*.35));el.style.setProperty('--ring-turn',(t*24)+'deg');
 el.style.setProperty('--ring-x',crown.x+'px');el.style.setProperty('--ring-y',crown.y+'px');el.style.setProperty('--ring-width',(crown.radius*2)+'px');el.style.setProperty('--ring-height',(crown.ry*2)+'px');el.style.setProperty('--core-y',crown.coreY+'px');el.style.setProperty('--orbit-on',String(ease((t-12)/1.4)*(1-ease((t-17.1)/1.85))));el.dataset.filmTime=t.toFixed(2);
 const paths=trails.current?.querySelectorAll<SVGPathElement>('.hero-object-trail');if(trails.current){trails.current.setAttribute('viewBox','0 0 '+W+' '+H);}
 props.current.forEach((p,i)=>{if(!p)return;const q=propAt(t,i,W,H),old=propAt(Math.max(0,t-.22),i,W,H),cue=gameCueAt(t,i);
 p.style.width=q.size+'px';p.style.height=q.size+'px';p.style.transform='translate3d('+q.x+'px,'+q.y+'px,0) translate(-50%,-50%) rotate('+q.roll+'deg)';p.style.opacity=String(q.opacity);p.style.zIndex=q.z>0&&t>11.5?'8':'3';p.dataset.propCenterY=q.y.toFixed(2);p.dataset.propRadius=(q.size/2).toFixed(2);p.dataset.propOpacity=q.opacity.toFixed(3);p.dataset.propCenterX=q.x.toFixed(2);p.style.setProperty('--intro-label',String((1-ease((t-12)/.6))*q.born));p.style.setProperty('--plate',String((1-ease((t-12)/1.4))*q.born));p.style.setProperty('--game-motion',String(1-ease((t-12)/1.4)));p.style.setProperty('--game-impact',String(cue.hit));p.style.setProperty('--game-attention',String(g.aims[i]));p.style.setProperty('--game-focus',String(cue.focus));p.style.setProperty('--game-reveal',String(cue.reveal));p.dataset.gamePhase=cue.phase;
 // Trails are drawn from the actual object positions, not decorative unrelated circles.
 const line=paths?.[i];if(line){line.setAttribute('d','M'+old.x+' '+old.y+' Q'+((old.x+q.x)/2)+' '+((old.y+q.y)/2-8)+' '+q.x+' '+q.y);line.setAttribute('opacity',String(q.opacity*(.55*cue.hit+.24*ease((t-12)/.9)*(1-ease((t-17.1)/.7))+.6*ease((t-17.1)/.4))*(1-ease((t-18.5)/.7))));}});
 e.style.opacity='0';raf=requestAnimationFrame(render);
 };raf=requestAnimationFrame(render);return()=>{disposed=true;ended=true;cancelAnimationFrame(raf);};
 },[]);
 return <div ref={root} className="hero-opening" data-shot={shot} aria-hidden="true">
 <div ref={world} className="hero-world"><Arena/><div className="hero-gate-light"/><div className="hero-ground-light"/><div className="hero-floor-activation"/></div>
 <HeroTheatre getTime={getFilmTime}/>
 <div className="hero-back-glow"/><div className="hero-rings"><i/><i/><i/></div>
 <HeroAtmosphere getTime={getFilmTime}/><div ref={shadow} className="hero-contact-shadow"/><div ref={actor} className="hero-actor"><Character costume="tuxedo" motion="film-host" filmClock={getFilmTime} cleanFace direction={1}/></div>
 <svg ref={trails} className="hero-trails" aria-hidden="true">{names.map((n,i)=><path className="hero-object-trail" key={n} fill="none" stroke={gameColors[i]} strokeWidth="3" strokeLinecap="round" opacity="0"/>)}</svg>
 <HeroObjectCinema getTime={getFilmTime}/>{names.map((n,i)=><div className="hero-prop" data-game-index={i} key={n} style={{'--game-color':gameColors[i]} as React.CSSProperties} ref={node=>{props.current[i]=node;}}><div className="hero-game-halo"/><div className="hero-game-impact"/><GameArt index={GAME_ART[i]}/><span className="hero-game-caption" title={n}><em>{gameTags[i]}</em><b>{shortNames[i]}</b><small>{challenges[i]}</small></span></div>)}

 <div ref={fx} className="hero-energy">{Array.from({length:34},(_,i)=><i key={i} style={{left:(seed(i+3)*100)+'%',top:(seed(i+99)*100)+'%',animationDelay:(-seed(i+15)*3)+'s',animationDuration:(1.1+seed(i+45)*2)+'s'}}/>)}</div>
 <div className="hero-speed-lines"/><div className="hero-impact-glow"/><div className="hero-accent"/><div className="hero-title-core"/><div className="hero-final-stars">{Array.from({length:22},(_,i)=><i key={i} style={{left:(8+seed(i+201)*84)+'%',top:(10+seed(i+301)*80)+'%',animationDelay:(-seed(i+401)*1.7)+'s'}}/>)}</div><div className="hero-vignette"/><div className="hero-film-bars"/>
 <div className="hero-fusion-flash" aria-hidden="true"/><div className="hero-film-title"><div className="hero-title-backplate"/><div className="hero-title-burst"/><div className="hero-title-lockup"><div className="hero-title-rule hero-host-rule"/><p className="hero-host-signature"><span className="hero-host-sticker"><Portrait face="laugh" cleanFace/></span><span className="hero-host-name">박종범의</span></p><h2><span className="hero-title-first">Brain</span><span className="hero-title-second">Survivor</span></h2><div className="hero-title-rule"/><small>2026 FAMILY GAME SHOW</small></div></div>
 </div>;
}
