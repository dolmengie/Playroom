import {useEffect,useRef,useState} from 'react';

type SafariDocument=Document&{webkitFullscreenElement?:Element|null;webkitFullscreenEnabled?:boolean;webkitExitFullscreen?:()=>void|Promise<void>};
type SafariElement=HTMLElement&{webkitRequestFullscreen?:()=>void|Promise<void>};
const current=()=>document.fullscreenElement||(document as SafariDocument).webkitFullscreenElement||null;
export function useGameFullscreen(active:boolean){
 const [native,setNative]=useState(()=>!!current());
 const [fallback,setFallback]=useState(false);
 const [notice,setNotice]=useState('');
 const owner=useRef<'auto'|'manual'|'game'|'join'|null>(null);
 const firstInteraction=useRef(false);
 const pending=useRef(false),previous=useRef(active),sequence=useRef(0);
 useEffect(()=>{const sync=()=>{const on=!!current();setNative(on);if(on){setFallback(false);setNotice('');}else if(!pending.current){owner.current=null;}};document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);return()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync);};},[]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),4200);return()=>clearTimeout(id);},[notice]);
 const enter=(mode:'auto'|'manual'|'game'|'join')=>{
  firstInteraction.current=true;
  if(current()){if(mode==='manual')owner.current='manual';return;}
  if(pending.current)return;
  const root=document.documentElement as SafariElement;
  const request=root.requestFullscreen||root.webkitRequestFullscreen;
  const id=++sequence.current;owner.current=mode;pending.current=true;
  const fail=()=>{if(sequence.current!==id)return;pending.current=false;owner.current=null;setFallback(true);if(mode==='manual'||mode==='auto')setNotice('이 브라우저에서는 주소창을 숨길 수 없어 화면 맞춤 모드로 표시합니다.');};
  if(!request){fail();return;}
  // Call directly in a trusted click, before any await/network request.
  try{const result=request.call(root);Promise.resolve(result).then(()=>{if(sequence.current!==id)return;pending.current=false;setNative(!!current());if(!current())fail();}).catch(fail);}catch{fail();}
 };
 const exit=()=>{firstInteraction.current=true;++sequence.current;pending.current=false;owner.current=null;setFallback(false);setNotice('');const d=document as SafariDocument;const leave=d.exitFullscreen||d.webkitExitFullscreen;if(current()&&leave){try{void Promise.resolve(leave.call(d)).catch(()=>{});}catch{}}};
 const toggle=()=>{if(current())exit();else enter('manual');};
 // Some browsers may grant activation to the new document. Otherwise use the
 // first genuine touch/click/key, without consuming the click's normal action.
 useEffect(()=>{
  const attempt=(e:Event)=>{if(firstInteraction.current||!e.isTrusted)return;
   if(e instanceof KeyboardEvent&&(e.repeat||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey))return;
   if(e instanceof PointerEvent&&(!e.isPrimary||e.button!==0))return;
   if(e.target instanceof Element&&e.target.closest('.fullscreen-toggle'))return;
   enter('auto');
  };
  if(navigator.userActivation?.isActive&&!firstInteraction.current)enter('auto');
  document.addEventListener('pointerup',attempt,true);
  document.addEventListener('click',attempt,true);
  document.addEventListener('keydown',attempt,true);
  return()=>{document.removeEventListener('pointerup',attempt,true);document.removeEventListener('click',attempt,true);document.removeEventListener('keydown',attempt,true);};
 },[]);
 useEffect(()=>{if(previous.current&&!active){if(owner.current==='game')exit();else setFallback(false);}previous.current=active;},[active]);
 return {native,fallback,notice,enter,exit,toggle};
}
