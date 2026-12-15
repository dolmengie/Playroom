import {useEffect,useRef,useState} from 'react';

type SafariDocument=Document&{webkitFullscreenElement?:Element|null;webkitExitFullscreen?:()=>void|Promise<void>};
type SafariElement=HTMLElement&{webkitRequestFullscreen?:()=>void|Promise<void>};
const current=()=>document.fullscreenElement||(document as SafariDocument).webkitFullscreenElement||null;
export function useGameFullscreen(){
 const [native,setNative]=useState(()=>!!current()),[fallback,setFallback]=useState(false),[notice,setNotice]=useState('');
 const attempted=useRef(false),pending=useRef(false),permissionRecovery=useRef(false);
 const exitForPermission=()=>{if(!current())return;const doc=document as SafariDocument;try{const result=(doc.exitFullscreen||doc.webkitExitFullscreen)?.call(doc);if(result&&typeof result.catch==='function')void result.catch(()=>{});}catch{/* Browser controls remain available via Back/Escape. */}};
 const suspendForPermission=()=>{permissionRecovery.current=true;attempted.current=true;setFallback(false);setNotice('');exitForPermission();};
 const resumeAfterPermission=()=>{if(!permissionRecovery.current)return;permissionRecovery.current=false;attempted.current=false;};
 useEffect(()=>{const sync=()=>{const on=!!current();setNative(on);if(on){if(permissionRecovery.current)exitForPermission();setFallback(false);setNotice('');}};document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);return()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync);};},[]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),4200);return()=>clearTimeout(id);},[notice]);
 const enter=()=>{
  if(permissionRecovery.current||attempted.current||pending.current)return;
  if(current()){attempted.current=true;return;}
  attempted.current=true;pending.current=true;
  const root=document.documentElement as SafariElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
  const fail=()=>{pending.current=false;if(permissionRecovery.current){exitForPermission();return;}if(current()){setNative(true);setFallback(false);return;}setFallback(true);setNotice('브라우저에서 전체화면을 제한해 화면 맞춤으로 표시합니다.');};
  if(!request){fail();return;}
  try{const result=request.call(root);if(result&&typeof result.then==='function'){void result.then(()=>{pending.current=false;if(permissionRecovery.current){exitForPermission();return;}setNative(!!current());if(!current())fail();}).catch(fail);}else{window.setTimeout(()=>{pending.current=false;if(permissionRecovery.current){exitForPermission();return;}if(!current())fail();},600);}}catch{fail();}
 };
 useEffect(()=>{
  const attempt=(e:Event)=>{if(attempted.current||!e.isTrusted)return;
   if(e instanceof KeyboardEvent&&(e.repeat||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey))return;
   enter();
  };
  if(navigator.userActivation?.isActive)enter();
  window.addEventListener('click',attempt,true);
  window.addEventListener('keydown',attempt,true);
  return()=>{window.removeEventListener('click',attempt,true);window.removeEventListener('keydown',attempt,true);};
 },[]);
 // Fullscreen remains active when moving between games, lobby and home.
 // The browser's own Back/Escape gesture remains available to exit.
 return {native,fallback,notice,suspendForPermission,resumeAfterPermission};
}
