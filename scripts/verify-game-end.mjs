import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=(p,replacements={})=>{let code=stripTypeScriptTypes(readFileSync(p,'utf8'));for(const [k,v] of Object.entries(replacements))code=code.replaceAll("'"+k+"'",JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');};
const design=load('src/roundDesign.ts'),engine=load('src/gameEngine.ts',{'./roundDesign':design});
const {getChallenge}=await import(engine);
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
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'ANSWERING');assert.ok(state.endsAt-Date.now()>14500&&state.endsAt-Date.now()<=15000);
 assert.equal(room.publicState(state).answerSeconds,15);const challenge=room.challenge(state);state.roundToken='active-token';await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:0,gameId:'clock',roundIndex:0,roundToken:'old-token'});assert.deepEqual(state.gameAnswers,{});assert.equal(messages.at(-1).command,'GAME_ANSWER');assert.equal(room.publicState(state).roundToken,'active-token');assert.ok(Math.abs(room.publicState(state).serverNow-Date.now())<1000);
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:0,gameId:'clock',roundIndex:2});assert.deepEqual(state.gameAnswers,{});assert.equal(messages.at(-1).command,'GAME_ANSWER');
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:1,gameId:'clock',roundIndex:0,roundToken:'active-token'});assert.equal(state.gameAnswers.a,1);
 await room.handleMessage(participant,'player',{type:'GAME_ANSWER',choice:2,gameId:'clock',roundIndex:0,roundToken:'active-token'});assert.equal(state.gameAnswers.a,1);assert.equal(messages.at(-1).room.gameAnswersCount,1);
 await room.handleMessage(host,'host',{type:'GAME_PAUSE'});assert.equal(state.status,'PAUSED');assert.equal(alarm,null);
 await room.handleMessage(host,'host',{type:'GAME_RESUME'});assert.equal(state.status,'PLAYING');assert.ok(state.endsAt>Date.now());
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'REVEALED');assert.ok(state.scoredRounds.includes('clock:0'));
 const score=state.participants[0].score;await room.alarm();assert.equal(state.participants[0].score,score);
 await room.handleMessage(host,'host',{type:'GAME_TEAMS_REVEAL'});await room.handleMessage(host,'host',{type:'GAME_TEAMS_CONFIRM'});const confirmAt=state.confirmedAt;assert.ok(confirmAt>0);assert.equal(room.publicState(state).confirmedAt,confirmAt);assert.equal(state.confirmedGroups.wrong,true);await room.handleMessage(host,'host',{type:'GAME_TEAMS_CONFIRM'});assert.equal(state.confirmedAt,confirmAt);await room.handleMessage(host,'host',{type:'GAME_NEXT'});assert.equal(state.status,'LOBBY');assert.equal(state.roundIndex,1);assert.equal(state.gamePhase,'WAITING');
 await room.handleMessage(host,'host',{type:'GAME_START'});assert.equal(state.gamePhase,'INTRO');assert.equal(room.publicState(state).introSeconds,5);assert.ok(state.endsAt-Date.now()>4800&&state.endsAt-Date.now()<=5000);state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'MEMORIZE');assert.ok(state.endsAt-Date.now()>5800&&state.endsAt-Date.now()<=6000);
 console.log('Round lifecycle, 15-second deadline, duplicate/stale answers, pause and next round verified.');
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
{const p={id:'a',teamId:'a',teamName:'A팀',members:[],token:'a',joinedAt:0,connected:true,score:0},q={...p,id:'b',teamId:'b',teamName:'B팀',token:'b'};let state={code:'123456',title:'two',hostToken:'host',status:'PLAYING',hostConnected:true,startedAt:0,endsAt:Date.now()+10000,participants:[p,q],teamNames:['A팀','B팀','C팀'],memberRoster:[],gameId:'ringtone',gamePhase:'ANSWERING',roundIndex:0,gameAnswers:{},scoredRounds:[]};let alarm=state.endsAt;const socket=id=>({readyState:1,send:()=>{},deserializeAttachment:()=>({participantId:id})});const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async t=>{alarm=t}}});const c=getChallenge(state.gameId,state.roundIndex,state.gameSeed);assert.equal(room.challenge(state).correctAnswer,undefined);assert.ok(Number.isInteger(c.answer)&&c.answer>=0&&c.answer<c.options.length);await room.handleMessage(socket('a'),'player',{type:'GAME_ANSWER',choice:c.answer});assert.deepEqual(state.gameAnswers,{a:c.answer});assert.equal(state.gamePhase,'ANSWERING');assert.ok(alarm>Date.now());await room.handleMessage(socket('b'),'player',{type:'GAME_ANSWER',choice:(c.answer+1)%c.options.length});assert.deepEqual(state.gameAnswers,{a:c.answer,b:(c.answer+1)%c.options.length});assert.equal(state.gamePhase,'REVEALED');assert.equal(alarm,null);assert.deepEqual(state.participants.map(p=>p.score),[100,0]);assert.equal(room.challenge(state).correctAnswer,c.answer);console.log('Early reveal: all enrolled teams, incorrect answer, empty slot verified.');}
console.log('Admin closure: 4 room statuses, repeated close, closed-room join and unauthenticated route verified.');

/* Dual-mode regression cases. */
{
 const player={id:'p',teamId:'b',teamName:'B팀',members:['참가자'],token:'player',joinedAt:0,connected:true,score:0};
 const owner={...player,id:'h',teamId:'a',teamName:'A팀',members:['관리자'],token:'never-issued',isHost:true};
 let state={code:'123456',title:'dual',mode:'game',hostToken:'host',status:'PLAYING',hostConnected:true,startedAt:0,endsAt:Date.now()+10000,participants:[owner,player],teamNames:['A팀','B팀'],memberRoster:['관리자','참가자'],gameId:'clock',gamePhase:'MEMORIZE',roundIndex:0,roundToken:'dual-round',gameAnswers:{},scoredRounds:[]};
 const msgs=[];const socket=(id,role)=>({readyState:1,bufferedAmount:0,send:m=>msgs.push(JSON.parse(m)),deserializeAttachment:()=>({participantId:id,role})});const h=socket('h','host'),p=socket('p','player');
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{},setAlarm:async()=>{}}});room.sockets.add(h);room.sockets.add(p);
 assert.equal(room.publicState(state,false).mode,'game');assert.deepEqual(room.publicState(state,false).game,room.publicState(state,true).game);assert.equal(room.publicState(state,false).game.correctAnswer,undefined);assert.equal(room.publicState({...state,mode:'recreation'},false).game.scene,undefined);assert.equal(room.publicState({...state,mode:undefined},false).mode,'recreation');
 assert.equal(room.publicState(state).participants[0].isHost,true);assert.equal(room.publicState(state).participants[0].token,undefined);
 const reserved=await room.fetch(new Request('https://room.internal/join',{method:'POST',body:JSON.stringify({teamName:'A팀',memberNames:['관리자']})}));assert.equal(reserved.status,409);
 await room.handleMessage(p,'player',{type:'GAME_END'});assert.equal(state.gamePhase,'MEMORIZE');await room.handleMessage(h,'host',{type:'GAME_ANSWER',choice:0});assert.deepEqual(state.gameAnswers,{});
 state.gamePhase='ANSWERING';state.endsAt=Date.now()+10000;const answer=getChallenge('clock',0).answer;
 await room.handleMessage(h,'host',{type:'GAME_ANSWER',choice:answer,roundToken:'stale'});assert.deepEqual(state.gameAnswers,{});
 await room.handleMessage(h,'host',{type:'GAME_ANSWER',choice:answer,roundToken:'dual-round'});assert.equal(state.gameAnswers.a,answer);assert.equal(state.gamePhase,'ANSWERING');
 await room.handleMessage(h,'host',{type:'GAME_ANSWER',choice:(answer+1)%4,roundToken:'dual-round'});assert.equal(state.gameAnswers.a,answer);
 await room.handleMessage(p,'player',{type:'GAME_ANSWER',choice:answer});assert.equal(state.gamePhase,'ANSWERING');assert.equal(state.gameAnswers.b,undefined);await room.handleMessage(p,'player',{type:'GAME_ANSWER',choice:answer,roundToken:'dual-round'});assert.equal(state.gamePhase,'REVEALED');assert.equal(state.participants[0].score,100);assert.equal(state.participants[1].score,100);
 await room.handleMessage(p,'player',{type:'GAME_TEAMS_REVEAL'});assert.equal(state.gamePhase,'REVEALED');await room.handleMessage(h,'host',{type:'GAME_TEAMS_REVEAL'});assert.equal(state.gamePhase,'TEAM_REVEAL');
 await room.handleMessage(h,'host',{type:'CAMERA_FRAME',frame:'data:image/jpeg;base64,AAAA'});assert.equal(msgs.at(-1).type,'CAMERA_FRAME');
 await room.handleMessage(h,'host',{type:'GAME_TEAMS_CONFIRM'});assert.equal(state.gamePhase,'TEAM_CONFIRMED');await room.handleMessage(h,'host',{type:'GAME_NEXT'});assert.notEqual(state.roundToken,'dual-round');assert.equal(state.roundIndex,1);
 state={...state,mode:'recreation',status:'PLAYING',gamePhase:'ANSWERING',endsAt:Date.now()+10000,gameAnswers:{}};await room.handleMessage(h,'host',{type:'GAME_ANSWER',choice:answer});assert.deepEqual(state.gameAnswers,{});
 console.log('Dual mode authority, reserved team, shared challenge, scoring and round isolation verified.');
}

/* Concurrent answers and persisted room creation/rejoin. */
{
 let state=null,alarm=null;const messages=[];
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async t=>{alarm=t}}});
 const request=(path,body)=>new Request('https://room.internal/'+path,{method:'POST',body:JSON.stringify(body)});
 const invalid=await room.fetch(request('create',{code:'123456',title:'invalid',mode:'game',teamNames:['A팀','B팀'],hostTeam:'A팀',hostMembers:[]}));assert.equal(invalid.status,400);assert.equal(state,null);
 const created=await room.fetch(request('create',{code:'123456',title:'game',mode:'game',teamNames:['A팀','B팀'],memberRoster:['관리자','참가자'],hostTeam:'A팀',hostMembers:['관리자']}));assert.equal(created.status,200);const creation=await created.json();assert.equal(creation.mode,'game');assert.equal(state.participants.length,1);assert.equal(state.participants[0].isHost,true);assert.equal(creation.hostToken,state.hostToken);
 const hostId=state.participants[0].id,hostTeamId=state.participants[0].teamId;
 const host={readyState:1,bufferedAmount:0,send:m=>messages.push(JSON.parse(m)),deserializeAttachment:()=>({role:'host',participantId:hostId})};
 const duplicate=await room.fetch(request('join',{teamName:'B팀',memberNames:['관리자']}));assert.equal(duplicate.status,409);
 const joined=await room.fetch(request('join',{teamName:'B팀',memberNames:['참가자']}));assert.equal(joined.status,200);const j=await joined.json();
 const player={readyState:1,bufferedAmount:0,send:m=>messages.push(JSON.parse(m)),deserializeAttachment:()=>({role:'player',participantId:j.participantId})};room.sockets.add(host);room.sockets.add(player);
 await room.setHostConnected(true);assert.equal(state.participants[0].connected,true);await room.setConnected(player,true);
 await room.handleMessage(host,'host',{type:'SELECT_GAME',gameId:'number-combo'});await room.handleMessage(host,'host',{type:'GAME_START'});
 await room.handleMessage(player,'player',{type:'GAME_PAUSE'});assert.equal(state.status,'PLAYING');
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'MEMORIZE');
 const n=messages.length;await room.handleMessage(host,'host',{type:'CAMERA_FRAME',frame:'data:image/jpeg;base64,AAAA'});assert.equal(messages.length,n);
 await room.handleMessage(host,'host',{type:'GAME_PAUSE'});assert.equal(state.status,'PAUSED');await room.handleMessage(host,'host',{type:'GAME_RESUME'});assert.equal(state.status,'PLAYING');
 state.endsAt=Date.now()-1;await room.alarm();assert.equal(state.gamePhase,'ANSWERING');
 const d=(await import(design)).getDesignedRound('number-combo',0,state.gameSeed);
 await Promise.all([room.handleMessage(host,'host',{type:'GAME_ANSWER',sequence:d.solution,roundToken:state.roundToken}),room.handleMessage(player,'player',{type:'GAME_ANSWER',sequence:d.solution,roundToken:state.roundToken})]);
 assert.equal(Object.keys(state.gameAnswers).length,2);assert.ok(state.gameAnswers[hostTeamId]!==undefined);assert.ok(state.gameAnswers[j.teamId]!==undefined);assert.equal(state.gamePhase,'REVEALED');assert.equal(state.participants[0].score,100);assert.equal(state.participants[1].score,100);assert.equal(alarm,state.expiresAt);
 room.sockets.delete(host);await room.setHostConnected(false);assert.equal(state.participants[0].connected,false);assert.equal(state.participants[0].score,100);
 const resumed=await room.fetch(request('admin-resume',{}));assert.equal(resumed.status,200);assert.equal((await resumed.json()).mode,'game');assert.equal(state.participants[0].teamId,hostTeamId);
 console.log('Concurrent direct answers, pause authority, creation, privacy and host reconnect verified.');
}

/* Same game twice, token-based rejoin and authenticated reload. */
{
 let state=null;const messages=[];const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{},setAlarm:async()=>{}}});
 const req=(path,body,token)=>new Request('https://room.internal/'+path,{method:'POST',body:JSON.stringify(body),headers:token?{authorization:'Bearer '+token}:{}});
 await room.fetch(req('create',{code:'123456',title:'test',mode:'recreation',teamNames:['A','B'],memberRoster:['member']}));
 const join=await (await room.fetch(req('join',{teamName:'A',memberNames:['member']}))).json();
 assert.equal((await room.fetch(req('join',{teamName:'A',memberNames:['member']}))).status,403);
 assert.equal((await room.fetch(req('join',{teamName:'A',memberNames:['member'],resumeToken:join.token}))).status,200);
 assert.equal((await room.fetch(req('resume-player',{},'wrong'))).status,401);
 assert.equal((await room.fetch(req('resume-player',{},join.token))).status,200);
 const socket={readyState:1,send:m=>messages.push(JSON.parse(m)),deserializeAttachment:()=>({participantId:join.participantId,role:'player'})};
 const host={readyState:1,send:()=>{},deserializeAttachment:()=>({role:'host'})};
 for(let n=1;n<=10;n++){
   await room.handleMessage(host,'host',{type:'SELECT_GAME',gameId:'clock'});await room.handleMessage(host,'host',{type:'GAME_START'});
   state.endsAt=Date.now()-1;await room.alarm();state.endsAt=Date.now()-1;await room.alarm();
   const choice=getChallenge('clock',0,state.gameSeed).answer;
   await room.handleMessage(socket,'player',{type:'GAME_ANSWER',choice});assert.equal(state.gamePhase,'ANSWERING');
   await room.handleMessage(socket,'player',{type:'GAME_ANSWER',choice,roundToken:state.roundToken});assert.equal(state.participants[0].score,n*100);
   await room.handleMessage(host,'host',{type:'GAME_END'});
 }
 console.log('10 repeat-game cycles: score, missing-token rejection and authenticated session recovery passed.');
}

/* Exercise real SQLite syntax for D1 admin attempt reservation and expiry. */
{
 const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(':memory:');
 const DB={prepare(sql){const statement=db.prepare(sql);let values=[];return {bind(...args){values=args;return this;},async run(){const r=statement.run(...values);return {meta:{changes:Number(r.changes)}};},async first(){return statement.get(...values)??null;},async all(){return {results:statement.all(...values)};}}}};
 const login=(password,ip='192.0.2.1')=>worker.fetch(new Request('https://playroom.test/api/admin/login',{method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({password})}),{DB});
 for(let i=0;i<5;i++)assert.equal((await login('incorrect')).status,401);
 const blocked=await login('1234');assert.equal(blocked.status,429);assert.equal(blocked.headers.get('retry-after'),'60');
 assert.equal((await login('1234','192.0.2.2')).status,200);
 db.exec('UPDATE admin_login_attempts SET expires_at=0');
 const allowed=await login('1234');assert.equal(allowed.status,200);assert.equal(allowed.headers.get('cache-control'),'no-store');assert.ok((await allowed.json()).token);
 assert.equal((await login('incorrect')).status,401);
 db.close();console.log('SQLite-backed login limit, IP isolation, successful reset and expiry passed.');
}

/* Network timing: ten sample patterns, outlier rejection and immutable anchors. */
{
 const {oneWayDelay,adjustedServerTime}=await import(load('src/sessionTiming.ts'));
 for(let n=1;n<=10;n++){
   const delay=n*20, samples=[delay*2,delay*2+40,NaN,-1,4500];
   assert.equal(oneWayDelay(samples),delay);
   assert.equal(adjustedServerTime(10000,samples),10000+delay);
   const clock=localDeadline('network',20000,adjustedServerTime(10000,samples),100000+delay,null);
   assert.equal(clock.local,110000);
   assert.strictEqual(localDeadline('network',20000,10100,100100,clock),clock);
 }
 assert.equal(oneWayDelay([]),0);assert.equal(oneWayDelay([2000]),500);assert.equal(adjustedServerTime(undefined,[20]),undefined);
 console.log('10 timing sample patterns: delay estimate and stable deadline passed.');
}

/* Heartbeat must echo only a valid nonce; old clients still get PONG. */
{
 const state={code:'123456',title:'heartbeat',hostToken:'host',status:'LOBBY',participants:[],teamNames:['A','B'],memberRoster:[],gameId:null,gamePhase:'WAITING',roundIndex:0,gameAnswers:{},scoredRounds:[]};
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state)}});
 const messages=[],socket={send:m=>messages.push(JSON.parse(m))};
 for(let i=0;i<10;i++){await room.handleMessage(socket,'player',{type:'PING',nonce:i});assert.equal(messages.at(-1).type,'PONG');assert.equal(messages.at(-1).nonce,i);}
 await room.handleMessage(socket,'player',{type:'PING'});assert.equal(messages.at(-1).nonce,undefined);
 await room.handleMessage(socket,'player',{type:'PING',nonce:'invalid'});assert.equal(messages.at(-1).nonce,undefined);
 console.log('Heartbeat nonce isolation: 10 valid values and legacy/invalid requests.');
}

/* Expiry without a list request, terminal close, archived points and token rotation. */
{
 let state=null,alarm=null;const messages=[],closed=[];
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async v=>{alarm=v}}});
 const req=(path,body,token)=>new Request('https://room.internal/'+path,{method:'POST',body:JSON.stringify(body),headers:token?{authorization:'Bearer '+token}:{}});
 await room.fetch(req('create',{code:'123456',title:'lifecycle',teamNames:['A','B'],memberRoster:['one','two']}));
 assert.equal(alarm,state.expiresAt);
 const first=await (await room.fetch(req('join',{teamName:'A',memberNames:['one']}))).json();
 const second=await (await room.fetch(req('join',{teamName:'B',memberNames:['two']}))).json();
 const host={readyState:1,send:m=>messages.push(JSON.parse(m)),close:(code)=>closed.push(code),deserializeAttachment:()=>({role:'host'})};
 const player={readyState:1,send:()=>{},deserializeAttachment:()=>({role:'player',participantId:first.participantId})};
 room.sockets.add(host);
 await room.handleMessage(host,'host',{type:'SELECT_GAME',gameId:'clock'});await room.handleMessage(host,'host',{type:'GAME_START'});
 state.endsAt=Date.now()-1;await room.alarm();state.endsAt=Date.now()-1;await room.alarm();
 const choice=getChallenge('clock',0,state.gameSeed).answer;
 await room.handleMessage(player,'player',{type:'GAME_ANSWER',choice,roundToken:state.roundToken});
 await room.fetch(req('leave',{},first.token));assert.equal(state.participants.length,1);
 const rejoin=await (await room.fetch(req('join',{teamName:'A',memberNames:['one']}))).json();
 assert.equal(rejoin.teamId,first.teamId);assert.notEqual(rejoin.token,first.token);assert.equal(state.gameAnswers[rejoin.teamId],choice);
 assert.equal((await room.fetch(req('resume-player',{},first.token))).status,401);
 await room.fetch(req('leave',{},rejoin.token));state.endsAt=Date.now()-1;await room.alarm();
 const restored=await (await room.fetch(req('join',{teamName:'A',memberNames:['one']}))).json();
 assert.equal(state.participants.find(p=>p.teamId===restored.teamId).score,100);
 await room.handleMessage(host,'host',{type:'GAME_END'});assert.equal(alarm,state.expiresAt);
 state.expiresAt=Date.now()-1;await room.alarm();assert.equal(state.status,'ENDED');assert.equal(alarm,null);
 assert.deepEqual(closed,[4001]);assert.equal(messages.at(-1).room.status,'ENDED');assert.equal(room.sockets.size,0);
 assert.equal((await room.fetch(req('join',{teamName:'B',memberNames:['two']}))).status,410);
 console.log('Room expiry, terminal close, archived score, same-team rejoin, old token rejection passed.');
}
assert.equal((await worker.fetch(new Request('https://playroom.test/api/unknown'),{})).status,404);

/* Public lists omit member names; selected room retains the existing join picker. */
{
 const state={code:'123456',title:'privacy test',hostToken:'host',status:'LOBBY',participants:[{id:'p',teamId:'t',teamName:'A',members:['private-member'],token:'private-token',joinedAt:123,connected:false,score:200}],teamNames:['A','B'],memberRoster:['private-member'],gameId:null,gamePhase:'WAITING',roundIndex:0,gameAnswers:{},scoredRounds:[]};
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state)}});
 const summary=await (await room.fetch(new Request('https://room.internal/summary'))).json();
 assert.deepEqual(summary.room.memberRoster,[]);assert.deepEqual(summary.room.participants[0].members,[]);assert.equal(summary.room.participants[0].score,0);assert.ok(!JSON.stringify(summary).includes('private-member'));assert.ok(!JSON.stringify(summary).includes('private-token'));
 const details=await (await room.fetch(new Request('https://room.internal/details'))).json();assert.deepEqual(details.room.memberRoster,['private-member']);assert.ok(!JSON.stringify(details).includes('private-token'));
 console.log('Privacy regression: list redacted, selected-room picker retained, tokens absent.');
}
assert.equal((await worker.fetch(new Request('https://playroom.test/api/admin/defaults'),{})).status,401);

await import('./verify-camera-entry.mjs');
