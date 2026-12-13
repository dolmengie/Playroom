import {useEffect,useRef,useState} from 'react';

type SafariDocument=Document&{webkitFullscreenElement?:Element|null};
type SafariElement=HTMLElement&{webkitRequestFullscreen?:()=>void|Promise<void>};
const current=()=>document.fullscreenElement||(document as SafariDocument).webkitFullscreenElement||null;
export function useGameFullscreen(){
 const [native,setNative]=useState(()=>!!current()),[fallback,setFallback]=useState(false),[notice,setNotice]=useState('');
 const attempted=useRef(false),pending=useRef(false);
 useEffect(()=>{const sync=()=>{const on=!!current();setNative(on);if(on){setFallback(false);setNotice('');}};document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);return()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync);};},[]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),4200);return()=>clearTimeout(id);},[notice]);
 const enter=(mode:'auto'|'game'|'join')=>{
  if(current()||pending.current)return;
  attempted.current=true;pending.current=true;
  const root=document.documentElement as SafariElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
  const fail=()=>{pending.current=false;if(current()){setNative(true);setFallback(false);return;}setFallback(true);if(mode==='auto')setNotice('브라우저에서 전체화면을 제한해 화면 맞춤으로 표시합니다.');};
  if(!request){fail();return;}
  try{const result=request.call(root);if(result&&typeof result.then==='function'){void result.then(()=>{pending.current=false;setNative(!!current());if(!current())fail();}).catch(fail);}else{window.setTimeout(()=>{pending.current=false;if(!current())fail();},600);}}catch{fail();}
 };
 useEffect(()=>{
  const attempt=(e:Event)=>{if(attempted.current||!e.isTrusted)return;
   if(e instanceof KeyboardEvent&&(e.repeat||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey))return;
   enter('auto');
  };
  if(navigator.userActivation?.isActive)enter('auto');
  window.addEventListener('click',attempt,true);
  window.addEventListener('keydown',attempt,true);
  return()=>{window.removeEventListener('click',attempt,true);window.removeEventListener('keydown',attempt,true);};
 },[]);
 // Fullscreen remains active when moving between games, lobby and home.
 // The browser's own Back/Escape gesture remains available to exit.
 return {native,fallback,notice,enter};
}
