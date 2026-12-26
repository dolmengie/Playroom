import {useEffect} from 'react';
export function useAdminKeyboard(enabled:boolean){
 useEffect(()=>{
  if(!enabled)return;
  const root=document.querySelector<HTMLElement>('.app[data-screen=home]'),home=root?.querySelector<HTMLElement>('.brain-home[data-lobby-mode=admin]');
  if(!root||!home)return;
  const viewport=window.visualViewport;
  let raf=0,baseline=window.innerHeight,pointer=false,blurTimer:ReturnType<typeof setTimeout>|undefined;
  const clear=()=>{root.removeAttribute('data-admin-editing');root.style.removeProperty('--admin-visible-height');root.style.removeProperty('--admin-visible-top');};
  const sync=()=>{
   const active=document.activeElement as HTMLElement|null;
   const focused=!!active?.matches('input,textarea')&&!!home.querySelector('.home-create')?.contains(active);
   if(!focused){
    // A tap on the form must finish before a layout change can move its target.
    if(root.dataset.adminEditing==='true'&&(pointer||baseline-(viewport?.height??window.innerHeight)>60)){
     if(!pointer&&!blurTimer)blurTimer=setTimeout(()=>{blurTimer=undefined;if(!home.contains(document.activeElement)||!document.activeElement?.matches('input,textarea')){clear();baseline=window.innerHeight;}},700);
     return;
    }
    clear();baseline=window.innerHeight;return;
   }
   if(blurTimer){clearTimeout(blurTimer);blurTimer=undefined;}
   const h=Math.round(viewport?.height??window.innerHeight),top=Math.round(viewport?.offsetTop??0);
   if(!matchMedia('(pointer:coarse)').matches&&baseline-h<60&&window.innerHeight-h<60){clear();return;}
   root.dataset.adminEditing='true';root.style.setProperty('--admin-visible-height',h+'px');root.style.setProperty('--admin-visible-top',top+'px');
   // Measure again after the layout changes and scroll only the admin pane.
   const pane=home.getBoundingClientRect(),field=active!.getBoundingClientRect(),margin=12;
   if(field.bottom>pane.bottom-margin)home.scrollTop+=field.bottom-pane.bottom+margin;
   else if(field.top<pane.top+margin)home.scrollTop-=pane.top+margin-field.top;
  };
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(sync);};
  const down=()=>{pointer=true;if(blurTimer){clearTimeout(blurTimer);blurTimer=undefined;}};const up=()=>{pointer=false;schedule();};
  home.addEventListener('pointerdown',down,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true);
  home.addEventListener('focusin',schedule);home.addEventListener('focusout',schedule);
  window.addEventListener('resize',schedule);viewport?.addEventListener('resize',schedule);viewport?.addEventListener('scroll',schedule);
  schedule();
  return()=>{cancelAnimationFrame(raf);if(blurTimer)clearTimeout(blurTimer);home.removeEventListener('pointerdown',down,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);clear();home.removeEventListener('focusin',schedule);home.removeEventListener('focusout',schedule);window.removeEventListener('resize',schedule);viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);};
 },[enabled]);
}
