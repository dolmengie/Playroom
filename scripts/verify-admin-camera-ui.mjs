import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,extname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
// Fail even without Chromium if editing CSS reverses the room cards.
const keyboardCss=readFileSync('src/game-ux.css','utf8');
const editingGrid=keyboardCss.match(/\[data-admin-editing=true\] \.brain-home\[data-lobby-mode=admin\]>\.home-grid\.admin-grid\s*\{([^}]+)\}/);
assert.ok(editingGrid&&/flex-direction\s*:\s*column\s*;/.test(editingGrid[1]),'Keyboard editing must preserve room management before creation');
console.log('Admin keyboard CSS order contract passed');
if(!process.env.GITHUB_ACTIONS&&!process.env.TEST_BROWSER){console.log('Browser layout checks run in GitHub Actions or TEST_BROWSER=1.');process.exit(0);}
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(x=>x&&existsSync(x));assert.ok(chrome,'Chromium executable required');
const load=async(path,replacements={})=>{let c=stripTypeScriptTypes(readFileSync(path,'utf8'));for(const [k,v] of Object.entries(replacements))c=c.replaceAll("'"+k+"'",JSON.stringify(v)).replaceAll('"'+k+'"',JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(c).toString('base64');};
const cameraTransportURL=await load('src/cameraTransport.ts');const designURL=await load('src/roundDesign.ts');const {getDesignedRound,directAnswer}=await import(designURL);const {getChallenge}=await import(await load('src/gameEngine.ts',{'./roundDesign':designURL}));const {BRAIN_GAMES}=await import(await load('src/brainGames.ts'));const {RESULT_DRUM_MS,RESULT_DRUM_END_MS,resultAt}=await import(await load('src/resultTimeline.ts'));
const base={code:'123456',title:'Brain Survivor 테스트',status:'LOBBY',hostConnected:true,participants:[],teamNames:['A팀','B팀','C팀','D팀'],memberRoster:['테스트1','테스트2','테스트3','테스트4','테스트5','테스트6','테스트7','테스트8'],gameId:null,gamePhase:'WAITING',roundIndex:0,roundCount:3,endsAt:null,game:null,gameAnswersCount:0,answeredTeamIds:[]};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{let u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){res.setHeader('content-type','application/json');res.end(JSON.stringify(u.pathname==='/api/admin/defaults'?{memberRoster:base.memberRoster.join(', '),hostMembers:'관리자'}:u.pathname.endsWith('/details')?{room:{...base,code:u.pathname.split('/')[3],hostConnected:false}}:u.pathname.endsWith('/join')?{token:'test',teamId:'A',room:{...base,participants:[{id:'p',teamId:'A',teamName:'A팀',name:'A팀',members:['테스트1'],connected:true,score:0}]}}:req.method==='POST'?{token:'test',code:base.code,hostToken:'test'}:{rooms:[{...base,hostConnected:false},{...base,code:'234567',hostConnected:false},{...base,code:'345678',hostConnected:false}]}));return;}let file=resolve('dist','.'+u.pathname);if(u.pathname==='/'||!existsSync(file))file=resolve('dist/index.html');if(!file.startsWith(resolve('dist')+'/')){res.writeHead(403).end();return;}try{res.setHeader('content-type',types[extname(file)]||'application/octet-stream');res.end(readFileSync(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const dir=mkdtempSync(join(tmpdir(),'playroom-layout-'));const proc=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',detached:process.platform!=='win32'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let port;for(let i=0;i<300;i++){try{port=Number(readFileSync(join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{await delay(100);}}assert.ok(port,'Chromium startup');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let seq=0;const pending=new Map();const exceptions=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);const item=pending.get(m.id);if(item){pending.delete(m.id);m.error?item.reject(new Error(m.error.message)):item.resolve(m.result);}};
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 await cmd('Page.enable');await cmd('Runtime.enable');
 const run=async(expression,userGesture=false)=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const until=async(selector)=>{for(let i=0;i<180;i++){if(await run('!!document.querySelector('+JSON.stringify(selector)+')'))return;await delay(50);}throw new Error('Missing '+selector);};
 const click=async(selector)=>{await until(selector);await run('document.querySelector('+JSON.stringify(selector)+').click()');await delay(60);};
 const waitFrames=()=>run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
 const source=`(()=>{const NativeAudio=window.Audio;window.__testAudio=[];window.__testOsc=[];window.__testBuffer=[];const oscillatorStart=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){const r=oscillatorStart.apply(this,args);window.__testOsc.push({hz:this.frequency.value,type:this.type,state:this.context.state});return r;};const originalDrums=new WeakSet();const nativeDecode=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=function(...args){const p=nativeDecode.apply(this,args);p.then(b=>{if(Math.abs(b.duration-7.65)<.025)originalDrums.add(b);},()=>{});return p;};const bufferStart=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){const r=bufferStart.apply(this,args);const item={originalDrum:originalDrums.has(this.buffer),duration:this.buffer?.duration||0,rate:this.buffer?.sampleRate||0,state:this.context.state,startedAt:Date.now(),offset:args[1]||0,stopped:false,endedAt:0};this.__playroomTestBuffer=item;this.addEventListener('ended',()=>{item.endedAt=Date.now();},{once:true});window.__testBuffer.push(item);return r;};const bufferStop=AudioBufferSourceNode.prototype.stop;AudioBufferSourceNode.prototype.stop=function(...args){if(this.__playroomTestBuffer)this.__playroomTestBuffer.stopped=true;return bufferStop.apply(this,args);};window.Audio=function(...args){const a=new NativeAudio(...args);window.__testAudio.push(a);return a;};window.Audio.prototype=NativeAudio.prototype;const nativePlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(new URLSearchParams(location.search).has('audioBlocked')&&!window.__allowTestSound)return Promise.reject(new DOMException('blocked','NotAllowedError'));return nativePlay.call(this);};window.__fullscreenRequests=0;const original=Element.prototype.requestFullscreen;if(original)Element.prototype.requestFullscreen=function(...args){window.__fullscreenRequests++;return original.apply(this,args);};const q=new URLSearchParams(location.search);sessionStorage.removeItem('brain-host-room-v1');if(q.get('restore')!=='1'){localStorage.removeItem('brain-player-seat-v2');sessionStorage.removeItem('brain-player-session');}if(q.get('admin')==='1'){sessionStorage.setItem('brain-admin-token','test');localStorage.setItem('brain-host-session',JSON.stringify({role:'host',code:'123456',token:'test'}));}else{sessionStorage.removeItem('brain-admin-token');localStorage.removeItem('brain-host-session');}let sockets=[];window.__sent=[];class MockSocket{static OPEN=1;readyState=1;constructor(){sockets.push(this);setTimeout(()=>{this.onopen?.();this.onmessage?.({data:JSON.stringify({type:'STATE',room:window.__room})});},10)}send(data){const message=JSON.parse(data);window.__sent.push(message);if(message.type==='PING'){queueMicrotask(()=>{if(this.readyState===1)this.onmessage?.({data:JSON.stringify({type:'PONG',nonce:message.nonce,at:Date.now()})});});return;}window.__onSend?.(message);}close(code=1000){if(this.readyState===3)return;this.readyState=3;sockets=sockets.filter(s=>s!==this);this.onclose?.({code});}}window.__room=${JSON.stringify(base)};window.WebSocket=MockSocket;window.__signal=m=>{for(const s of sockets)s.onmessage?.({data:JSON.stringify(m)});};const NativePeer=window.RTCPeerConnection;window.__NativePeer=NativePeer;window.RTCPeerConnection=class extends NativePeer{constructor(){super({iceServers:[]});}};window.__emit=r=>{window.__room=r;for(const s of sockets)s.onmessage?.({data:JSON.stringify({type:'STATE',room:r})});};window.__cameraRequests=0;window.__cameraMode='denied';window.__joinRequests=0;const nativeFetch=window.fetch;const nativeInterval=window.setInterval;window.setInterval=function(fn,ms,...args){if(ms===4000)window.__refreshLobby=fn;return nativeInterval.call(this,fn,ms,...args);};window.__lobbyOverride=null;window.fetch=function(input,init){if(String(input).includes('/join'))window.__joinRequests++;if(String(input)==='/api/rooms'&&(!init||init.method==='GET')&&window.__lobbyOverride!==null)return Promise.resolve(new Response(JSON.stringify({rooms:window.__lobbyOverride}),{headers:{'content-type':'application/json'}}));return nativeFetch.call(this,input,init);};try{Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{window.__cameraRequests++;throw new DOMException(window.__cameraMode==='denied'?'denied':'no test camera',window.__cameraMode==='denied'?'NotAllowedError':'NotFoundError')}});}catch{}})();`;
 await cmd('Page.addScriptToEvaluateOnNewDocument',{source});
 await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{const native=window.visualViewport;const vv=new EventTarget();let override=null;Object.defineProperties(vv,{height:{get:()=>override??native.height},offsetTop:{get:()=>native.offsetTop}});Object.defineProperty(window,'visualViewport',{value:vv});window.__keyboardHeight=h=>{override=h;vv.dispatchEvent(new Event('resize'));};})()`});
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const sizes=[[320,570],[390,740],[740,360],[914,411],[1536,691],[1440,900]];
 for(const [width,height] of sizes){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await cmd('Page.navigate',{url:url+'/?admin=1'});await until('.welcome-enter');await click('.welcome-enter');await until('.home-create input');await waitFrames();
  const geometry=await run(`(()=>{const h=document.querySelector('.home-brand h1'),b=document.querySelector('.home-brand').getBoundingClientRect(),range=document.createRange();range.selectNodeContents(h);const text=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);return {ok:text.every(r=>r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1),text:text.map(r=>[r.left,r.right]),brand:[b.left,b.right]}})()`);
  assert.ok(geometry.ok,'Brand text in column '+width+'x'+height+' '+JSON.stringify(geometry));
  if(height>width||width===914){
   for(let i=0;i<3;i++){
    await run('document.querySelectorAll(".home-create-fields input")['+i+'].focus()');
    await run('window.__keyboardHeight('+Math.round(height*.55)+')');
    await delay(120);await waitFrames();
    const focus=await run(`(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return {editing:document.querySelector('.brain-app').dataset.adminEditing,inside:r.top>=-1&&r.bottom<=visualViewport.height+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e,value:e.value}})()`);
    assert.ok(focus.editing==='true'&&focus.inside,'Focused field stays visible '+i+' '+JSON.stringify(focus));
    const order=await run(`(()=>{const list=document.querySelector('.admin-grid .lobby-room-panel').getBoundingClientRect(),form=document.querySelector('.admin-grid .home-create').getBoundingClientRect();return {listBottom:list.bottom,formTop:form.top}})()`);
    assert.ok(order.listBottom<=order.formTop+1,'Keyboard must preserve room management before creation '+width+'x'+height+' '+JSON.stringify(order));

    await cmd('Input.insertText',{text:'x'});assert.ok(await run('document.activeElement.value.includes("x")'));
    await run('document.activeElement.blur();window.__keyboardHeight(null)');await delay(80);await waitFrames();
    assert.ok(await run('!document.querySelector(".brain-app").hasAttribute("data-admin-editing")'),'Editing layout restored');
   }
   // Real press/release while the field loses focus must not move the button.
   await run('document.querySelectorAll(".home-create-fields input")[2].focus();window.__keyboardHeight('+Math.round(height*.55)+')');await delay(100);
   const press=await run(`(()=>{const a=document.querySelector('.home-create>.primary');a.scrollIntoView({block:'nearest'});a.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();window.__createTap=true;},{once:true});const r=a.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
   await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...press,button:'left',clickCount:1});await delay(100);
   await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...press,button:'left',clickCount:1});await delay(100);
   assert.ok(await run('window.__createTap===true'),'Creation CTA stays below the pointer through input blur');
   await run('document.activeElement.blur();window.__keyboardHeight(null)');await delay(100);
  }
  await click('.room-resume');await until('.brain-category-grid');
  const c=getChallenge('number-combo',2),d=getDesignedRound('number-combo',2);
  const game={...base,mode:'game',status:'PLAYING',gameId:'number-combo',gamePhase:'ANSWERING',roundIndex:2,endsAt:Date.now()+30000,participants:[{id:'host',teamId:'H',teamName:'A팀',name:'A팀',members:['관리자'],isHost:true,connected:true,score:0}],game:{...c,answerSpec:directAnswer('number-combo',d),scene:d}};
  await run('window.__emit('+JSON.stringify(game)+')');await until('.shared-answer-pad .submit');await waitFrames();
  const button=await run(`(()=>{const s=document.querySelector('.shared-answer-pad .submit'),r=s.getBoundingClientRect(),p=s.parentElement.getBoundingClientRect();return {height:r.height,bottom:r.bottom,padBottom:p.bottom,disabled:s.disabled}})()`);
  assert.ok(button.height>=46&&button.bottom<=button.padBottom+2&&button.disabled,'Submit button fits '+width+'x'+height+' '+JSON.stringify(button));
  if(width===914){
   const spec=directAnswer('number-combo',d);
   for(let i=0;i<spec.length;i++)await click('.balloon-answer-key:not(.erase):not(:disabled)');
   assert.ok(await run('!document.querySelector(".shared-answer-pad .submit").disabled'),'CTA enables after answering');
   await click('.shared-answer-pad .submit');
   assert.equal(await run('window.__sent.filter(m=>m.type==="GAME_ANSWER").length'),1,'One answer submission');
   if(!process.env.PLAYROOM_UI_ONLY||process.env.GITHUB_ACTIONS){
   const remote={id:'cam0',teamId:'P',teamName:'B팀',name:'B팀',members:['테스트'],connected:true,score:0};
   await run('window.__emit('+JSON.stringify({...game,gamePhase:'TEAM_REVEAL',endsAt:null,participants:[...game.participants,remote]})+')');await until('#team-video-cam0');
   await run(`(()=>{const c=document.createElement('canvas');c.width=2;c.height=2;window.__signal({type:'CAMERA_FRAME',fromId:'cam0',frame:c.toDataURL('image/jpeg')});})()`);
   await until('.camera-diagnose-open');await click('.camera-diagnose-open');await until('.camera-diagnostic-dialog');
   assert.ok(await run('document.querySelector(".camera-diagnostic-dialog").textContent.includes("B팀")'),'Host can diagnose the affected team from low-speed label');
   for(let i=0;i<6&&!await run('document.querySelector(".camera-diagnostic-dialog").textContent.includes("TURN 발급 (관리자)")');i++)await new Promise(r=>setTimeout(r,1000));
   assert.ok(await run('document.querySelector(".camera-diagnostic-dialog").textContent.includes("TURN 발급 (관리자)")&&document.querySelector(".camera-diagnostic-dialog").textContent.includes("TURN 발급 (참가자)")'),'Both TURN issuance results are visible');
   await click('.camera-diagnostic-dialog button');assert.ok(await run('!document.querySelector(".camera-diagnostic-dialog")'),'Diagnostic overlay closes without leaving the reveal');
   const connected=await run(`(async()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const ctx=canvas.getContext('2d');let n=0;const draw=()=>{ctx.fillStyle=n++%2?'#ff5500':'#3377ee';ctx.fillRect(0,0,640,480);};draw();const timer=setInterval(draw,100);const stream=canvas.captureStream(10),peer=new window.__NativePeer({iceServers:[]}),pending=[],early=[],gen='early-candidate-test';let offered=false;
     const signal=signal=>window.__signal({type:'SIGNAL',fromId:'cam0',signal});
     window.__onSend=async m=>{if(m.type!=='SIGNAL'||m.targetId!=='cam0'||m.signal.generation!==gen)return;const s=m.signal;if(s.type==='answer'){await peer.setRemoteDescription({type:'answer',sdp:s.sdp});for(const c of pending.splice(0))await peer.addIceCandidate(c);}else if(s.candidate){if(peer.remoteDescription)await peer.addIceCandidate(s.candidate);else pending.push(s.candidate);}};
     peer.onicecandidate=e=>{if(e.candidate){const candidate=e.candidate.toJSON();if(!offered)early.push(candidate);signal({type:'candidate',generation:gen,candidate});}};
     try{stream.getTracks().forEach(t=>peer.addTrack(t,stream));await peer.setLocalDescription(await peer.createOffer());for(let i=0;i<30&&!early.length;i++)await new Promise(r=>setTimeout(r,100));if(!early.length)return {ok:false,reason:'No local ICE candidate',gathering:peer.iceGatheringState};
       const offer=peer.localDescription.sdp.replace(/^a=candidate:.*(?:\\r?\\n|$)/gm,'').replace(/^a=end-of-candidates.*(?:\\r?\\n|$)/gm,'');
       signal({type:'offer',generation:gen,sdp:offer});offered=true;for(let i=0;i<80;i++){const v=document.querySelector('#team-video-cam0');if(v?.classList.contains('jb-camera-live')&&v.videoWidth>0&&v.currentTime>0){
         const {configureSender}=await import(${JSON.stringify(cameraTransportURL)});
         const sender=peer.getSenders().find(s=>s.track?.kind==='video'),settings=sender.track.getSettings();
         const turn=await configureSender(sender,settings,'turn'),low=sender.getParameters().encodings[0];
         const direct=await configureSender(sender,settings,'direct'),high=sender.getParameters().encodings[0];
         return {ok:turn&&direct&&low.maxBitrate===300000&&low.maxFramerate===12&&Math.abs(low.scaleResolutionDownBy-4/3)<.01&&high.maxBitrate===500000&&high.maxFramerate===15&&(high.scaleResolutionDownBy??1)===1,low,high,settings};
       }await new Promise(r=>setTimeout(r,100));}return {ok:false,peer:peer.connectionState,ice:peer.iceConnectionState,early:early.length,signals:window.__sent.filter(m=>m.type==='SIGNAL').map(m=>m.signal.type),video:document.querySelector('#team-video-cam0')?.outerHTML};
     }finally{clearInterval(timer);peer.close();stream.getTracks().forEach(t=>t.stop());window.__onSend=null;}
   })()`);
   assert.ok(connected.ok,'Reordered ICE candidate leads to actual live frames and native sender accepts both quality profiles '+JSON.stringify(connected));
   }else console.log('Local UI-only mode: native ICE test not executed (requires network interface).');
  }
  console.log('Admin UI '+width+'x'+height+': title, form and answer CTA passed');
 }
 if(!process.env.PLAYROOM_UI_ONLY||process.env.GITHUB_ACTIONS){
  const {build}=await import('vite');
  const result=await build({configFile:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},
   build:{write:false,lib:{entry:'scripts/camera-session-browser.jsx',formats:['iife'],name:'CameraSession'}}});
  const code=[result].flat()[0].output.find(item=>item.type==='chunk'&&item.isEntry).code;
  await cmd('Page.navigate',{url:'about:blank'});await until('body');
  await run(`document.body.innerHTML='<style>video,img{width:22vw;height:27vh}</style><main></main>'`);
  const result8=await run(code+'\nCameraSession.exercise()');
  assert.deepEqual(result8.repairs,['p4']);
  assert.equal(result8.offers.length,9);
  assert.equal(result8.offers[8],'p4');
  assert.equal(result8.connected,16);
  assert.deepEqual(result8.rates,Array(8).fill(240000));
  assert.equal(result8.idleFrames,0);
  console.log('8 native WebRTC senders, 18 reveals, one targeted recovery and no idle JPEG passed');
 }
}finally{
 // Request a graceful browser shutdown before closing the debugging socket.
 if(ws?.readyState===1)try{ws.send(JSON.stringify({id:999999,method:'Browser.close'}));}catch{}
 server.close();
 // Chromium may still be writing its profile after SIGTERM. Wait for the
 // process to exit, then retry transient filesystem contention from children.
 if(proc.exitCode===null&&proc.signalCode===null){
  const exited=new Promise(r=>proc.once('exit',r));
  await Promise.race([exited,delay(1000)]);
  if(proc.exitCode===null&&proc.signalCode===null)proc.kill('SIGTERM');await Promise.race([exited,delay(3000)]);
  if(proc.exitCode===null&&proc.signalCode===null){
   proc.kill('SIGKILL');await Promise.race([exited,delay(3000)]);
  }
 }
 assert.ok(proc.exitCode!==null||proc.signalCode!==null,'Chromium did not exit');
 ws?.close();
 // The browser parent may have exited while its own children still write.
 // Kill only this test's isolated process group; never unrelated Chromium.
 if(process.platform!=='win32'&&proc.pid){try{process.kill(-proc.pid,'SIGKILL');}catch(e){if(e.code!=='ESRCH')throw e;}}
 await delay(250);
 rmSync(dir,{recursive:true,force:true,maxRetries:20,retryDelay:150});
}
