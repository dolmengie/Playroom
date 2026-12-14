import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=(p,replacements={})=>{let code=stripTypeScriptTypes(readFileSync(p,'utf8'));for(const [k,v] of Object.entries(replacements))code=code.replaceAll("'"+k+"'",JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');};
const design=load('src/roundDesign.ts'),engine=load('src/gameEngine.ts',{'./roundDesign':design});
const {RoomDurableObject,default:worker}=await import(load('worker/index.ts',{'../src/gameEngine':engine,'../src/roundDesign':design,'../src/briefingTimeline':load('src/briefingTimeline.ts')}));
let count=0;
for(const phase of ['WAITING','INTRO','MEMORIZE','ANSWERING','REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'])for(const status of ['PLAYING','PAUSED']){
 const player={id:'p',teamId:'a',teamName:'A팀',members:['가족'],token:'p',joinedAt:0,connected:true,score:200};
 let state={code:'123456',title:'test',hostToken:'host',status,hostConnected:true,hostDisconnectedPause:true,startedAt:0,endsAt:Date.now()+10000,pausedRemaining:10000,participants:[player],teamNames:['A팀','B팀'],memberRoster:['가족'],gameId:'rice-thief',gamePhase:phase,roundIndex:2,gameAnswers:{a:0},scoredRounds:['rice-thief:0','rice-thief:1']};
 let alarm=state.endsAt;const msgs=[];const socket={readyState:1,send:m=>msgs.push(JSON.parse(m))};
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async t=>{alarm=t}}});room.sockets.add(socket);
 await room.handleMessage(socket,'host',{type:'GAME_END'});
 assert.equal(state.status,'LOBBY');assert.equal(state.gameId,null);assert.equal(state.gamePhase,'WAITING');assert.equal(state.roundIndex,0);assert.equal(state.endsAt,null);assert.equal(state.pausedRemaining,null);assert.equal(state.hostDisconnectedPause,false);assert.deepEqual(state.gameAnswers,{});assert.equal(alarm,null);assert.deepEqual(state.participants,[player]);assert.deepEqual(state.scoredRounds,['rice-thief:0','rice-thief:1']);assert.equal(msgs.at(-1).room.gameId,null);
 await room.handleMessage(socket,'host',{type:'SELECT_GAME',gameId:'clock'});assert.equal(state.gameId,'clock');await room.handleMessage(socket,'host',{type:'GAME_START'});assert.equal(state.gamePhase,'INTRO');assert.equal(state.status,'PLAYING');assert.ok(alarm>Date.now());assert.equal(state.participants[0].score,200);count++;
}
console.log('Mini-game end, preserved room and next-game start verified in '+count+' server scenarios.');

/* Regression scenarios for duplicate commands, stale answers and timed rounds. */
{
 const player={id:'p',teamId:'a',teamName:'A팀',members:['가족'],token:'p',joinedAt:0,connected:true,score:0};
 let state={code:'123456',title:'test',hostToken:'host',status:'LOBBY',hostConnected:true,startedAt:0,endsAt:null,participants:[player,{...player,id:'p2',teamId:'b',teamName:'B팀',token:'p2',connected:false}],teamNames:['A팀','B팀'],memberRoster:['가족'],gameId:'clock',gamePhase:'WAITING',roundIndex:0,gameAnswers:{},scoredRounds:[]};
 let alarm=null;const messages=[];const host={readyState:1,send:m=>messages.push(JSON.parse(m))};const participant={...host,deserializeAttachment:()=>({participantId:'p'})};
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async t=>{alarm=t}}});room.sockets.add(host);room.sockets.add(participant);
 await room.handleMessage(host,'host',{type:'GAME_START'});
 const first=state.endsAt;await room.handleMessage(host,'host',{type:'GAME_START'});assert.equal(state.endsAt,first);
 await room.handleMessage(host,'host',{type:'SELECT_GAME',gameId:'target'});assert.equal(state.gameId,'clock');
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'MEMORIZE');assert.ok(state.endsAt>Date.now());
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'ANSWERING');assert.ok(state.endsAt-Date.now()>9500&&state.endsAt-Date.now()<=10000);
 const challenge=room.challenge(state);state.roundToken='active-token';await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:0,gameId:'clock',roundIndex:0,roundToken:'old-token'});assert.deepEqual(state.gameAnswers,{});assert.equal(messages.at(-1).command,'GAME_ANSWER');assert.equal(room.publicState(state).roundToken,'active-token');assert.ok(Math.abs(room.publicState(state).serverNow-Date.now())<1000);
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:0,gameId:'clock',roundIndex:2});assert.deepEqual(state.gameAnswers,{});assert.equal(messages.at(-1).command,'GAME_ANSWER');
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:1,gameId:'clock',roundIndex:0});assert.equal(state.gameAnswers.a,1);
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:2,gameId:'clock',roundIndex:0});assert.equal(state.gameAnswers.a,1);assert.equal(messages.at(-1).room.gameAnswersCount,1);
 await room.handleMessage(host,'host',{type:'GAME_PAUSE'});assert.equal(state.status,'PAUSED');assert.equal(alarm,null);
 await room.handleMessage(host,'host',{type:'GAME_RESUME'});assert.equal(state.status,'PLAYING');assert.ok(state.endsAt>Date.now());
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'REVEALED');assert.ok(state.scoredRounds.includes('clock:0'));
 const score=state.participants[0].score;await room.alarm();assert.equal(state.participants[0].score,score);
 await room.handleMessage(host,'host',{type:'GAME_TEAMS_REVEAL'});await room.handleMessage(host,'host',{type:'GAME_TEAMS_CONFIRM'});const confirmAt=state.confirmedAt;assert.ok(confirmAt>0);assert.equal(room.publicState(state).confirmedAt,confirmAt);assert.equal(state.confirmedGroups.wrong,true);await room.handleMessage(host,'host',{type:'GAME_TEAMS_CONFIRM'});assert.equal(state.confirmedAt,confirmAt);await room.handleMessage(host,'host',{type:'GAME_NEXT'});assert.equal(state.status,'LOBBY');assert.equal(state.roundIndex,1);assert.equal(state.gamePhase,'WAITING');
 await room.handleMessage(host,'host',{type:'GAME_START'});assert.equal(state.gamePhase,'INTRO');assert.equal(room.publicState(state).introSeconds,5);assert.ok(state.endsAt-Date.now()>4800&&state.endsAt-Date.now()<=5000);state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'MEMORIZE');assert.ok(state.endsAt-Date.now()>5800&&state.endsAt-Date.now()<=6000);
 console.log('Round lifecycle, 10-second deadline, duplicate/stale answers, pause and next round verified.');
}

{
 const player={id:'p',teamId:'a',teamName:'A팀',members:[],token:'p',joinedAt:0,connected:true,score:0};let state={code:'123456',title:'test',hostToken:'host',status:'PLAYING',hostConnected:true,startedAt:0,endsAt:Date.now()+10000,participants:[player],teamNames:['A팀','B팀'],memberRoster:[],gameId:'balloon-pop',gamePhase:'ANSWERING',roundIndex:1,gameAnswers:{},scoredRounds:[]};
 const messages=[],host={readyState:1,send:m=>messages.push(JSON.parse(m))},participant={...host,deserializeAttachment:()=>({participantId:'p'})};const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{},setAlarm:async()=>{}}});room.sockets.add(host);
 assert.deepEqual(room.publicState(state).game.options,[]);assert.equal(room.publicState({...state,gamePhase:'MEMORIZE'},false).game.scene,undefined);assert.equal(room.publicState(state).game.scene,undefined);
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:0,sequence:'7777777',gameId:'balloon-pop',roundIndex:1});assert.deepEqual(state.gameAnswers,{});
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',sequence:'7258164',gameId:'balloon-pop',roundIndex:1});assert.equal(room.publicState(state).gameAnswersCount,1);
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.participants[0].score,100);assert.equal(room.publicState(state).gameResults[0].correct,true);
 state={...state,gamePhase:'ANSWERING',endsAt:Date.now()+10000,gameAnswers:{},scoredRounds:[]};await room.handleMessage(participant,'player',{type:'GAME_ANSWER',sequence:'2758164',gameId:'balloon-pop',roundIndex:1});assert.equal(state.gameAnswers.a,-1);state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.participants[0].score,100);assert.equal(room.publicState(state).gameResults[0].correct,false);
 console.log('Balloon exact ordered input, invalid sequences, hidden solutions and scoring passed.');
 state={...state,gameId:'number-combo',gamePhase:'ANSWERING',roundIndex:0,gameSeed:77,endsAt:Date.now()+10000,gameAnswers:{},scoredRounds:[]};const {getDesignedRound}=await import(design);const correct=getDesignedRound('number-combo',0,77).solution;assert.equal(room.publicState(state).game.options.length,0);await room.handleMessage(participant,'player',{type:'GAME_ANSWER',sequence:correct,gameId:'number-combo',roundIndex:0});state.endsAt=Date.now()-1;await room.alarm();assert.equal(room.publicState(state).gameResults[0].correct,true);
}

const {localDeadline}=await import(load('src/sessionTiming.ts'));const first=localDeadline('r:1',15000,5000,100000,null);assert.equal(first.local,110000);assert.strictEqual(localDeadline('r:1',15000,5100,100500,first),first);assert.equal(localDeadline('r:2',25000,15000,120000,first).local,130000);assert.equal(localDeadline('r:2',null,15000,120000,first),null);assert.equal(localDeadline('legacy',25000,undefined,120000,null).local,25000);console.log('Server/local deadline synchronization, stable repeated state, stale round token passed.');

const {briefingAt,BRIEFING_SECONDS}=await import(load('src/briefingTimeline.ts'));assert.equal(BRIEFING_SECONDS,18.5);assert.equal(briefingAt(18.5,18.5).stage,'explain');assert.equal(briefingAt(18.5,15.51).stage,'explain');assert.equal(briefingAt(18.5,15.5).stage,'demo');assert.equal(briefingAt(18.5,5).stage,'start');assert.equal(briefingAt(18.5,0).stage,'start');for(let n=0;n<=1850;n++){const x=briefingAt(18.5,18.5-n/100);assert.ok(x.demoElapsed>=0&&x.demoElapsed<=10.5);assert.ok(x.demoRemaining>=0);if(x.stage==='demo')assert.ok(x.demoDuration>=10);}console.log('Briefing slate order and separate demonstration clock verified.');

// Repeated deadline samples at different refresh steps and reconnect offsets.
for(const step of [1,7,16,33,60,100,173,250,500,997]){let last=-1;for(let ms=0;ms<=18500;ms+=step){const x=briefingAt(18.5,(18500-ms)/1000),rank=['explain','demo','start'].indexOf(x.stage);assert.ok(rank>=last);last=rank;if(rank===0)assert.equal(x.demoElapsed,0);if(rank===2)assert.ok(x.demoElapsed>10.49);}assert.equal(briefingAt(18.5,0).stage,'start');}console.log('Ten clock sampling patterns verified without stage reversal.');

const {briefingSeconds}=await import(load('src/briefingTimeline.ts'));assert.equal(briefingSeconds(0),18.5);for(const r of [1,2]){assert.equal(briefingSeconds(r),5);for(let n=0;n<=500;n++){const t=briefingAt(briefingSeconds(r),n/100);assert.equal(t.stage,'start');assert.equal(t.demoDuration,0);}}console.log('Rounds 2 and 3 skip all explanations.');

const {cameraForEntry}=await import(load('src/cameraEntry.ts'));let cameraChecks=0;
for(const name of ['NotFoundError','DevicesNotFoundError','NotReadableError','TrackStartError','AbortError','OverconstrainedError','ConstraintNotSatisfiedError','NotSupportedError']){assert.equal(await cameraForEntry({getUserMedia:async()=>{throw new DOMException('unavailable',name)}}),null);cameraChecks++;}
for(const name of ['NotAllowedError','PermissionDeniedError','SecurityError','PermissionDismissedError']){await assert.rejects(cameraForEntry({getUserMedia:async()=>{throw new DOMException('denied',name)}}),/카메라 권한을 허용해야/);cameraChecks++;}
assert.equal(await cameraForEntry(undefined),null);await assert.rejects(cameraForEntry(undefined,false),/HTTPS/);await assert.rejects(cameraForEntry({getUserMedia:async()=>{throw Error('unknown')}}),/확인하지 못했습니다/);cameraChecks+=3;
const track={enabled:true,readyState:'live',stop(){}};const camera={getVideoTracks:()=>[track],getTracks:()=>[track]};assert.equal(await cameraForEntry({getUserMedia:async constraints=>{assert.equal(constraints.audio,false);return camera;}}),camera);assert.equal(track.enabled,false);cameraChecks++;console.log('Camera entry policy: '+cameraChecks+' cases passed.');

for(const total of [18.5,5])for(let n=1;n<=5;n++){assert.equal(briefingAt(total,n).countdown,n);assert.equal(briefingAt(total,n-.99).countdown,n);}assert.equal(briefingAt(18.5,5.01).countdown,0);assert.equal(briefingAt(18.5,0).countdown,1);console.log('Three-second explanation and five-second synchronized countdown passed.');

// Camera keeps full-frame capture and selects only a labelled front wide lens.
{let stopped=false,requested=[],zoom=0;const mk=(id,face='user')=>{const track={enabled:true,readyState:'live',getSettings:()=>({deviceId:id,facingMode:face}),getCapabilities:()=>({zoom:{min:.5,max:2}}),applyConstraints:async c=>{zoom=c.advanced[0].zoom;},stop(){if(id==='front')stopped=true;}};return {getTracks:()=>[track],getVideoTracks:()=>[track]};};const first=mk('front'),wide=mk('wide');const got=await cameraForEntry({getUserMedia:async c=>{requested.push(c);return c.video.deviceId?wide:first;},enumerateDevices:async()=>[{kind:'videoinput',deviceId:'rear',label:'Back ultra wide'},{kind:'videoinput',deviceId:'wide',label:'Front ultra wide'}]});assert.equal(got,wide);assert.ok(stopped);assert.equal(requested[1].video.deviceId.exact,'wide');assert.equal(requested[0].video.resizeMode.ideal,'none');assert.equal(zoom,.5);assert.equal(got.getVideoTracks()[0].enabled,false);console.log('Wide front camera preference, no crop, minimum zoom and disabled pre-reveal track passed.');}

for(const status of ['LOBBY','PLAYING','PAUSED','ENDED']){let state={code:'123456',title:'close',hostToken:'host',status,hostConnected:true,startedAt:0,endsAt:status==='ENDED'?null:Date.now()+10000,pausedRemaining:status==='ENDED'?null:1000,participants:[],teamNames:['A','B'],memberRoster:[],gameId:'rice-thief',gamePhase:'MEMORIZE',roundIndex:0,gameAnswers:{},scoredRounds:[]};let alarm=state.endsAt;const messages=[],socket={readyState:1,send:m=>messages.push(JSON.parse(m))};const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null}}});room.sockets.add(socket);const req=()=>new Request('https://room.internal/admin-end',{method:'POST'});assert.equal((await room.fetch(req())).status,200);assert.equal(state.status,'ENDED');assert.equal(state.endsAt,null);assert.equal(alarm,null);const before=messages.length;assert.equal((await room.fetch(req())).status,200);assert.equal(messages.length,before);assert.equal((await room.fetch(new Request('https://room.internal/join',{method:'POST',body:'{}'}))).status,410);}
assert.equal((await worker.fetch(new Request('https://playroom.test/api/admin/rooms/123456/end',{method:'POST'}),{})).status,401);
console.log('Admin closure: 4 room statuses, repeated close, closed-room join and unauthenticated route verified.');
