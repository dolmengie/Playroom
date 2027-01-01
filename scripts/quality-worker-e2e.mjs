/* Real, isolated Cloudflare Worker + D1 + Durable Object end-to-end contract.
 * No mocks, production URL, remote bindings, or real participant data.
 */
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temp = mkdtempSync(join(tmpdir(), 'playroom-quality-'));
const fixture = join(temp,'assets');
mkdirSync(fixture);
writeFileSync(join(fixture,'index.html'), '<!doctype html><title>isolated QA fixture</title>');
const state = join(temp, 'state');
// Deliberately do not load the deployed Wrangler bindings or database ID.
const productionConfig = readFileSync(join(root,'wrangler.toml'),'utf8');
const compatibilityDate = productionConfig.match(/^compatibility_date\s*=\s*"([0-9-]+)"/m)?.[1];
const compatibilityFlags = JSON.parse(productionConfig.match(/^compatibility_flags\s*=\s*(\[[^\n]+\])/m)?.[1] || '[]');
assert.match(compatibilityDate||'',/^\d{4}-\d{2}-\d{2}$/,'production runtime date must be explicit');
const isolatedConfig=join(temp,'wrangler.json');
writeFileSync(isolatedConfig,JSON.stringify({
  name:'playroom-quality-isolated',main:join(root,'worker','index.ts'),
  compatibility_date:compatibilityDate,compatibility_flags:compatibilityFlags,
  assets:{directory:fixture,binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:['/','/index.html','/api','/api/*']},
  durable_objects:{bindings:[{name:'ROOMS',class_name:'RoomDurableObject'}]},
  migrations:[{tag:'v1',new_sqlite_classes:['RoomDurableObject']}],
  d1_databases:[{binding:'DB',database_name:'playroom-quality-db',database_id:crypto.randomUUID()}]
}));
const cli = join(root,'node_modules','wrangler','bin','wrangler.js');
const results = [];
const required = JSON.parse(readFileSync(join(root,'scripts','quality-contracts.json'),'utf8')).worker;
const reportPath = resolve(process.env.QUALITY_REPORT || 'quality-results/worker-e2e.json');
const env = {...process.env, CI:'true', WRANGLER_SEND_METRICS:'false'};
for (const key of Object.keys(env)) if (/^(CLOUDFLARE_|CF_API_|CF_ACCOUNT_)/i.test(key)) delete env[key];
const sockets = new Set();
let worker, base;
const closed = proc => proc.exitCode !== null || proc.signalCode !== null;
function record(id, fn) {
  return (async () => {
    const start = Date.now();
    try { await fn(); results.push({id,status:'passed',durationMs:Date.now()-start}); console.log('PASS '+id); }
    catch (error) { results.push({id,status:'failed',durationMs:Date.now()-start,error:error.message}); throw error; }
  })();
}
async function freePort() {
  const listener = createServer();
  await new Promise((ok, fail)=>{listener.once('error',fail);listener.listen(0,'127.0.0.1',ok);});
  const port = listener.address().port;
  await new Promise((ok,fail)=>listener.close(e=>e?fail(e):ok()));
  return port;
}
async function request(path, {body, token, cookie, status=200, method=body===undefined?'GET':'POST'}={}) {
  const headers = {'content-type':'application/json'};
  if(token) headers.authorization='Bearer '+token;
  if(cookie) headers.cookie=cookie;
  const response=await fetch(new URL(path,base),{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error'});
  assert.equal(response.status,status,method+' '+path.replace(/\d{6}/g,'[room]')+' unexpected status');
  return {data:await response.json(),headers:response.headers};
}
async function ws(code, token) {
  const url=new URL('/api/rooms/'+code+'/ws',base);url.protocol='ws:';url.searchParams.set('token',token);
  const socket=new WebSocket(url);sockets.add(socket);
  const events=[];let failure=false;
  socket.addEventListener('message', e=>{try{events.push(JSON.parse(e.data));}catch{failure=true;}});
  socket.addEventListener('error',()=>{failure=true;});
  await until(()=>socket.readyState===WebSocket.OPEN,10000,'WebSocket open',()=>failure||socket.readyState===WebSocket.CLOSED);
  return {
    socket, events,
    send:(type,extra={})=>socket.send(JSON.stringify({type,...extra})),
    wait:(predicate,label,ms=10000,after=0)=>until(()=>events.slice(after).find(predicate),ms,label,()=>failure||socket.readyState===WebSocket.CLOSED),
    room:(predicate,label,ms=10000,after=0)=>until(()=>events.slice(after).find(e=>e.type==='STATE'&&predicate(e.room))?.room,ms,label,()=>failure||socket.readyState===WebSocket.CLOSED),
    close:()=>socket.close(),
  };
}
async function until(predicate, ms, label, failed=()=>false) {
  const deadline=Date.now()+ms;
  while(Date.now()<deadline){const result=predicate();if(result)return result;if(failed())throw new Error(label+' disconnected or failed');await sleep(40);}
  throw new Error(label+' timed out');
}
async function rejectSocket(code) {
  const url=new URL('/api/rooms/'+code+'/ws',base);url.protocol='ws:';url.searchParams.set('token','invalid-synthetic-token');
  const socket=new WebSocket(url);sockets.add(socket);
  let rejected=false;socket.addEventListener('error',()=>{rejected=true;});socket.addEventListener('close',()=>{rejected=true;});
  await until(()=>rejected,5000,'unauthorized socket must be rejected',()=>socket.readyState===WebSocket.OPEN);
  assert.notEqual(socket.readyState,WebSocket.OPEN);
}
// Restart the same isolated bindings and persistent local state, not a new DB.
async function startWorker(){
  const port=await freePort();base='http://127.0.0.1:'+port;
  worker=spawn(process.execPath,[cli,'dev','--config',isolatedConfig,'--local','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--persist-to',state,'--show-interactive-dev-session','false'],{cwd:root,env,detached:process.platform!=='win32',stdio:'ignore'});
  let ready=false;const deadline=Date.now()+60000;
  while(Date.now()<deadline&&!closed(worker)){try{const r=await fetch(base+'/',{signal:AbortSignal.timeout(1500)});if(r.ok&&(await r.text()).includes('isolated QA fixture')){ready=true;break;}}catch{}await sleep(250);}
  assert.ok(ready,'local Worker did not start with isolated test assets');
}
async function hardStopWorker(){
  assert.notEqual(process.platform,'win32','cold restart requires process-group termination');
  assert.ok(worker&&!closed(worker),'cold restart requires a running Worker');
  process.kill(-worker.pid,'SIGKILL');
  await until(()=>closed(worker),10000,'hard-stopped Worker process exit');
}
const stateOf=(room,team)=>room.participants.find(p=>p.teamName===team);
async function exercise(mode, admin) {
  const prefix='worker.'+mode;
  const theme=mode==='game'?'classic':'new-year';
  const members=['QA_HOST','QA_ALPHA','QA_BETA'];
  const teams=['Host Team','Alpha Team','Beta Team'];
  let created, a, b, host, alpha, beta, active, originalA;
  await record(prefix+'.room-create-auth',async()=>{
    await request('/api/rooms',{body:{},status:401});
    for(const invalid of ['winter',null,['classic'],'constructor']){
      await request('/api/rooms',{token:admin,body:{theme:invalid,teamNames:teams},status:400});
    }
    ({data:created}=await request('/api/rooms',{token:admin,body:{title:'Synthetic QA',theme,mode,teamNames:teams,memberRoster:members,...(mode==='game'?{hostTeam:teams[0],hostMembers:[members[0]]}:{})}}));
    assert.equal(created.theme,theme);
    assert.match(created.code,/^\d{6}$/);assert.equal(created.mode,mode);assert.ok(created.hostToken);
  });
  const path='/api/rooms/'+created.code;
  await record(prefix+'.join-cookie-and-duplicates',async()=>{
    const first=await request(path+'/join',{body:{teamName:teams[1],memberNames:[members[1]]}});
    a=first.data;originalA=a;
    const cookie=first.headers.get('set-cookie');assert.match(cookie,/HttpOnly/i);assert.match(cookie,/Secure/i);assert.match(cookie,/SameSite=Strict/i);
    await request(path+'/join',{body:{teamName:teams[2],memberNames:[members[1]]},status:409});
    b=(await request(path+'/join',{body:{teamName:teams[2],memberNames:[members[2]]}})).data;
    await request(path+'/join',{body:{teamName:teams[1],memberNames:[members[1]]},status:403});
    await request(path+'/resume-player',{method:'POST',status:401});
    const resumed=(await request(path+'/resume-player',{method:'POST',cookie:cookie.split(';')[0]})).data;
    assert.equal(resumed.teamId,a.teamId);
    const summary=(await request('/api/rooms')).data.rooms.find(r=>r.code===created.code);
    assert.ok(summary);assert.deepEqual(summary.memberRoster,[]);assert.ok(summary.participants.every(p=>!p.members.length&&p.token===undefined));
    assert.equal(summary.hostToken,undefined);
    const detail=(await request(path+'/details')).data.room;
    for(const room of [summary,detail,a.room,b.room,resumed.room])assert.equal(room.theme,theme);
  });
  await record(prefix+'.real-multi-client-connection',async()=>{
    await rejectSocket(created.code);
    host=await ws(created.code,created.hostToken);alpha=await ws(created.code,a.token);beta=await ws(created.code,b.token);
    await host.room(r=>r.hostConnected&&stateOf(r,teams[1])?.connected&&stateOf(r,teams[2])?.connected,'both clients visible to host');
    await alpha.room(r=>r.hostConnected&&stateOf(r,teams[2])?.connected,'alpha sees beta');
    await beta.room(r=>r.hostConnected&&stateOf(r,teams[1])?.connected,'beta sees alpha');
  });
  await record(prefix+'.host-only-controls-and-synchronization',async()=>{
    alpha.send('SELECT_GAME',{gameId:'rice-thief'});alpha.send('PING',{nonce:1729});
    await alpha.wait(e=>e.type==='PONG'&&e.nonce===1729,'player ping');
    const detail=(await request(path+'/details')).data.room;assert.equal(detail.gameId,null);
    for(const retired of ['can-can','who-is-it']){host.send('SELECT_GAME',{gameId:retired});const nonce=1900+retired.length;host.send('PING',{nonce});await host.wait(e=>e.type==='PONG'&&e.nonce===nonce,'host ping');assert.equal((await request(path+'/details')).data.room.gameId,null,'Retired game cannot be newly selected');}
    host.send('SELECT_GAME',{gameId:'clock'});
    for(const client of [host,alpha,beta]){
      const selected=await client.room(r=>r.gameId==='clock'&&r.gamePhase==='WAITING','game selected');
      assert.equal(selected.theme,theme);
    }
    const ix=host.events.length;host.send('GAME_START');await host.room(r=>r.gamePhase==='INTRO','round intro',10000,ix);
  });
  await record(prefix+'.host-disconnect-auto-pause-resume',async()=>{
    const ix=alpha.events.length;host.close();
    await alpha.room(r=>r.status==='PAUSED'&&!r.hostConnected&&r.endsAt===null,'host loss pauses',10000,ix);
    host=await ws(created.code,created.hostToken);
    await host.room(r=>r.status==='PLAYING'&&r.hostConnected&&r.endsAt>r.serverNow,'host resumes');
    await alpha.room(r=>r.status==='PLAYING'&&r.hostConnected,'player sees resume',10000,ix);
  });
  await record(prefix+'.seat-recovery-and-stale-socket',async()=>{
    const staleSocket=alpha.socket;
    const grant=(await request(path+'/rejoin-code',{token:created.hostToken,body:{teamId:a.teamId}})).data;
    await request(path+'/rejoin-check',{body:{teamId:a.teamId,recoveryCode:'not-valid'},status:403});
    a=(await request(path+'/join',{body:{teamName:teams[1],memberNames:[members[1]],recoveryCode:grant.code}})).data;
    await until(()=>staleSocket.readyState===WebSocket.CLOSED,10000,'old participant socket retired');
    assert.equal(a.teamId,originalA.teamId);assert.ok(a.token!==originalA.token,'recovery must rotate seat token');
    await request(path+'/resume-player',{method:'POST',token:originalA.token,status:401});
    await request(path+'/rejoin-check',{body:{teamId:a.teamId,recoveryCode:grant.code},status:403});
    alpha=await ws(created.code,a.token);
    await host.room(r=>stateOf(r,teams[1])?.connected,'reconnected seat');
    await alpha.room(r=>stateOf(r,teams[1])?.connected,'new socket active');
  });
  await record(prefix+'.real-server-deadline-and-answer-privacy',async()=>{
    const memorized=await host.room(r=>r.gamePhase==='MEMORIZE','server timed to memorize',45000);
    assert.equal(memorized.game.correctAnswer,undefined);
    const [hour,minute]=memorized.game.scene.numbers;
    const correct=memorized.game.options.indexOf(hour+'시 '+minute+'분');assert.ok(correct>=0);
    const playerMem=await beta.room(r=>r.gamePhase==='MEMORIZE','player sees timed state',12000);
    assert.equal(playerMem.game.correctAnswer,undefined);
    assert.equal(Boolean(playerMem.game.scene),mode==='game','mode-specific scene visibility');
    active=await host.room(r=>r.gamePhase==='ANSWERING','server timed to answering',30000);
    assert.equal(active.game.scene,undefined,'Clock image hidden from host while answering');
    for(const client of [alpha,beta]){const answerState=await client.room(r=>r.gamePhase==='ANSWERING'&&r.roundToken===active.roundToken,'same answer round');assert.equal(answerState.game.scene,undefined,'Clock image hidden from player while answering');}
    const wrong=(correct+1)%active.game.options.length;
    alpha.send('GAME_ANSWER',{choice:correct,roundToken:'stale'});
    await alpha.wait(e=>e.type==='ERROR'&&e.command==='GAME_ANSWER','stale answer rejected');
    const payload={roundToken:active.roundToken,gameId:'clock',roundIndex:active.roundIndex};
    alpha.send('GAME_ANSWER',{...payload,choice:correct});
    await host.room(r=>r.gameAnswersCount===1,'one valid answer');
    alpha.send('GAME_ANSWER',{...payload,choice:wrong});
    if(mode==='game')host.send('GAME_ANSWER',{...payload,choice:correct});
    beta.send('GAME_ANSWER',{...payload,choice:wrong});
    const revealed=await host.room(r=>r.gamePhase==='REVEALED','all answers trigger reveal',12000);
    assert.equal(revealed.game.correctAnswer,correct);
    assert.equal(stateOf(revealed,teams[1]).score,100);assert.equal(stateOf(revealed,teams[2]).score,0);
    if(mode==='game')assert.equal(stateOf(revealed,teams[0]).score,100);
    for(const client of [alpha,beta])await client.room(r=>r.gamePhase==='REVEALED'&&r.game.correctAnswer===correct,'correct answer synchronized');
  });
  await record(prefix+'.reveal-confirm-next-and-close',async()=>{
    host.send('GAME_TEAMS_REVEAL');await host.room(r=>r.gamePhase==='TEAM_REVEAL','team reveal');
    host.send('GAME_TEAMS_CONFIRM');await beta.room(r=>r.gamePhase==='TEAM_CONFIRMED','team confirm');
    host.send('GAME_NEXT');const next=await host.room(r=>r.gamePhase==='WAITING'&&r.roundIndex===1,'next round');
    assert.notEqual(next.roundToken,active.roundToken);assert.equal(stateOf(next,teams[1]).score,100);
    await record(prefix+'.unanswered-timeout',async()=>{
      const before=host.events.length;host.send('GAME_START');
      const observed=await host.room(r=>r.roundIndex===1&&r.gamePhase==='MEMORIZE','second round memorize',35000,before);
      const [h,m]=observed.game.scene.numbers;
      const round=await host.room(r=>r.roundIndex===1&&r.gamePhase==='ANSWERING','second round answering',35000,before);
      assert.equal(round.game.scene,undefined,'Second round clock stays hidden during answers');
      const elapsed=round.endsAt-round.serverNow;assert.ok(elapsed>0);
      const correct=round.game.options.indexOf(h+'시 '+m+'분');assert.ok(correct>=0);
      alpha.send('GAME_ANSWER',{gameId:'clock',roundIndex:1,roundToken:round.roundToken,choice:correct});
      await host.room(r=>r.roundIndex===1&&r.gameAnswersCount===1,'one team answered',10000,before);
      const timeout=await host.room(r=>r.roundIndex===1&&r.gamePhase==='REVEALED','unanswered deadline automatic reveal',elapsed+10000,before);
      assert.ok(timeout.serverNow>=round.endsAt-250,'must not reveal early for absent teams');
      const missed=timeout.gameResults.find(p=>p.teamId===b.teamId);
      assert.equal(missed.choice,null);assert.equal(missed.correct,false);assert.equal(stateOf(timeout,teams[2]).score,0);
      const idx=beta.events.length;beta.send('GAME_ANSWER',{gameId:'clock',roundIndex:1,roundToken:round.roundToken,choice:correct});
      await beta.wait(e=>e.type==='ERROR'&&e.command==='GAME_ANSWER','late answer rejected',10000,idx);
      assert.equal(stateOf(timeout,teams[1]).score,200);
    });
    await request('/api/admin/rooms/'+created.code+'/end',{body:{},status:401});
    await request('/api/admin/rooms/'+created.code+'/end',{body:{},token:admin});
    await request(path+'/details',{status:404});
    const list=(await request('/api/rooms')).data.rooms;assert.ok(!list.some(r=>r.code===created.code));
  });
}
async function coldRoom(mode,admin){
  const teams=['Host Team','Alpha Team','Beta Team'],members=['QA_HOST','QA_ALPHA','QA_BETA'];
  const created=(await request('/api/rooms',{token:admin,body:{title:'Synthetic cold restart QA',theme:'new-year',mode,teamNames:teams,memberRoster:members,...(mode==='game'?{hostTeam:teams[0],hostMembers:[members[0]]}:{})}})).data;
  const path='/api/rooms/'+created.code;
  const a=(await request(path+'/join',{body:{teamName:teams[1],memberNames:[members[1]]}})).data;
  const b=(await request(path+'/join',{body:{teamName:teams[2],memberNames:[members[2]]}})).data;
  const host=await ws(created.code,created.hostToken),alpha=await ws(created.code,a.token),beta=await ws(created.code,b.token);
  await host.room(r=>r.hostConnected&&stateOf(r,teams[1])?.connected&&stateOf(r,teams[2])?.connected,'all cold-test seats online');
  host.send('SELECT_GAME',{gameId:'missing-card'});
  await host.room(r=>r.gameId==='missing-card'&&r.gamePhase==='WAITING','cold test game selection');
  return {mode,created,path,a,b,host,alpha,beta,teams};
}
function assertPreserved(room,before){
  assert.equal(room.theme,'new-year','theme must survive restart');
  assert.equal(room.roundToken,before.roundToken,'round identity must survive restart');
  assert.equal(room.roundIndex,before.roundIndex);
  assert.equal(room.gameId,before.gameId);
  assert.equal(room.game.prompt,before.game.prompt);
  assert.deepEqual(room.game.options,before.game.options);
  assert.deepEqual(room.participants.map(p=>[p.teamId,p.score]),before.participants.map(p=>[p.teamId,p.score]));
  assert.equal(room.gameAnswersCount,before.gameAnswersCount);
  assert.deepEqual(room.answeredTeamIds,before.answeredTeamIds);
}
async function pausedAfterRestart(entry,before){
  const detail=(await request(entry.path+'/details')).data.room;
  assert.equal(detail.status,'PAUSED','host-absent persisted timer must be paused');
  assert.equal(detail.hostConnected,false);
  assert.equal(detail.endsAt,null);
  assert.ok(detail.participants.every(p=>!p.connected),'offline seats must not be reported online');
  const alpha=await ws(entry.created.code,entry.a.token);
  const paused=await alpha.room(()=>true,'first player state after hard restart');
  assert.equal(paused.status,'PAUSED');assert.equal(paused.hostConnected,false);assert.equal(paused.endsAt,null);
  assert.equal(paused.gamePhase,before.gamePhase,'phase cannot advance without host');
  assertPreserved(paused,before);
  assert.equal(stateOf(paused,entry.teams[1]).connected,true);
  assert.ok(paused.participants.filter(p=>p.teamName!==entry.teams[1]).every(p=>!p.connected));
  return {alpha,paused};
}
async function closeColdRoom(entry,admin){
  await request('/api/admin/rooms/'+entry.created.code+'/end',{body:{},token:admin});
}
async function coldRestartContracts(admin){
  const modes=['recreation','game'];
  const memory=[],manual=[];
  for(const mode of modes){
    memory.push(await coldRoom(mode,admin));
    manual.push(await coldRoom(mode,admin));
  }
  for(const entry of manual){
    entry.host.send('GAME_START');
    await entry.host.room(r=>r.gamePhase==='INTRO','manual pause intro');
    entry.host.send('GAME_PAUSE');
    entry.before=await entry.host.room(r=>r.status==='PAUSED','manual pause saved');
  }
  for(const entry of memory)entry.host.send('GAME_START');
  for(const entry of memory)entry.before=await entry.host.room(r=>r.gamePhase==='MEMORIZE','memory before hard restart',45000);
  await hardStopWorker();
  // Restart after the original memory deadlines: alarm-first delivery must not
  // advance a phase or award points while no host is connected.
  await sleep(Math.max(0,Math.max(...memory.map(e=>e.before.endsAt))-Date.now())+500);
  await startWorker();
  const errors=[];
  for(const entry of memory){
    try{await record('worker.'+entry.mode+'.cold-restart-memory',async()=>{
      const {alpha,paused}=await pausedAfterRestart(entry,entry.before);
      assert.equal(paused.pausedRemaining,0);
      assert.equal(paused.game.correctAnswer,undefined);
      if(entry.mode==='game')assert.deepEqual(paused.game.scene,entry.before.game.scene);
      else assert.equal(paused.game.scene,undefined);
      const mark=alpha.events.length;
      alpha.send('PING',{nonce:7621});
      await alpha.wait(e=>e.type==='PONG'&&e.nonce===7621,'paused player ping',10000,mark);
      assert.ok(!alpha.events.slice(mark).some(e=>e.type==='STATE'&&e.room.gamePhase!=='MEMORIZE'));
      // Existing zero-remaining policy resumes the same round; a replay policy
      // is not introduced by the cold-start repair.
      const host=await ws(entry.created.code,entry.created.hostToken);
      const resume=await host.room(r=>r.hostConnected&&r.status==='PLAYING','host reconnect resumes');
      assertPreserved(resume,entry.before);
      await host.room(r=>r.gamePhase==='ANSWERING','memory deadline resumes to answering',15000);
      await closeColdRoom(entry,admin);
    });}catch(error){errors.push(error);}
  }
  for(const entry of manual){
    try{await record('worker.'+entry.mode+'.cold-restart-manual-pause',async()=>{
      // Host-first wakeup must not convert a deliberate pause into auto-resume.
      const host=await ws(entry.created.code,entry.created.hostToken);
      const paused=await host.room(()=>true,'host-first state after restart');
      assert.equal(paused.status,'PAUSED');assert.equal(paused.hostConnected,true);
      assert.equal(paused.endsAt,null);assert.equal(paused.pausedRemaining,entry.before.pausedRemaining);
      assert.equal(paused.gamePhase,entry.before.gamePhase);
      assertPreserved(paused,entry.before);
      assert.ok(paused.participants.filter(p=>!p.isHost).every(p=>!p.connected));
      host.send('GAME_RESUME');
      await host.room(r=>r.status==='PLAYING'&&r.endsAt>r.serverNow,'deliberate resume preserved');
      await closeColdRoom(entry,admin);
    });}catch(error){errors.push(error);}
  }
  if(errors.length)throw new AggregateError(errors,'cold restart memory/manual cases failed');
  const answering=[];
  for(const mode of modes)answering.push(await coldRoom(mode,admin));
  for(const entry of answering)entry.host.send('GAME_START');
  for(const entry of answering){
    const memorized=await entry.host.room(r=>r.gamePhase==='MEMORIZE','answer test memorize',45000);
    const correct=memorized.game.options.indexOf(memorized.game.scene.tokens[memorized.game.scene.marks[0]]);
    assert.ok(correct>=0,'independent missing-card answer');
    entry.correct=correct;
    const active=await entry.host.room(r=>r.gamePhase==='ANSWERING','answer before restart',30000);
    entry.alpha.send('GAME_ANSWER',{choice:correct,roundToken:active.roundToken});
    entry.before=await entry.host.room(r=>r.gamePhase==='ANSWERING'&&r.gameAnswersCount===1,'partial answer saved');
  }
  await hardStopWorker();
  await startWorker();
  for(const entry of answering){
    try{await record('worker.'+entry.mode+'.cold-restart-partial-answer',async()=>{
      const {alpha,paused}=await pausedAfterRestart(entry,entry.before);
      assert.equal(paused.gameAnswersCount,1);assert.equal(paused.game.correctAnswer,undefined);
      const ix=alpha.events.length;
      alpha.send('GAME_ANSWER',{choice:(entry.correct+1)%entry.before.game.options.length,roundToken:paused.roundToken});
      await alpha.wait(e=>e.type==='ERROR'&&e.command==='GAME_ANSWER','paused answer rejected',10000,ix);
      const host=await ws(entry.created.code,entry.created.hostToken);
      const resumed=await host.room(r=>r.status==='PLAYING'&&r.hostConnected,'host resumes partial answer');
      assertPreserved(resumed,entry.before);
      const revealed=await host.room(r=>r.gamePhase==='REVEALED','preserved deadline reveals',25000);
      assert.equal(revealed.game.correctAnswer,entry.correct);
      assert.equal(stateOf(revealed,entry.teams[1]).score,100,'original accepted answer scored once');
      assert.equal(stateOf(revealed,entry.teams[2]).score,0);
      assert.equal(revealed.gameResults.find(p=>p.teamId===entry.b.teamId).choice,null);
      if(entry.mode==='game')assert.equal(stateOf(revealed,entry.teams[0]).score,0);
      await closeColdRoom(entry,admin);
    });}catch(error){errors.push(error);}
  }
  if(errors.length)throw new AggregateError(errors,'cold restart partial-answer cases failed');
}


async function showRoundContracts(mode,admin){
 const teams=['Host','Alpha','Beta','Empty'],members=['HOST','ALPHA','BETA','LATE'];
 const created=(await request('/api/rooms',{token:admin,body:{title:'Synthetic global rounds',roundFormat:'show-rounds',mode,teamNames:teams,memberRoster:members,...(mode==='game'?{hostTeam:teams[0],hostMembers:[members[0]]}:{})}})).data;
 const path='/api/rooms/'+created.code;
 const a=(await request(path+'/join',{body:{teamName:teams[1],memberNames:[members[1]]}})).data;
 const b=(await request(path+'/join',{body:{teamName:teams[2],memberNames:[members[2]]}})).data;
 let host=await ws(created.code,created.hostToken),alpha=await ws(created.code,a.token),beta=await ws(created.code,b.token);
 const prefix='worker.'+mode+'.show-rounds';
 const ping=async(client,nonce)=>{client.send('PING',{nonce});await client.wait(e=>e.type==='PONG'&&e.nonce===nonce,'ping');};
 const action=async(type,extra,predicate,label)=>{const idx=host.events.length;host.send(type,extra);return host.room(predicate,label,10000,idx);};
 await record(prefix+'.scoring-and-progression',async()=>{
  const initial=await host.room(r=>r.hostConnected&&r.participants.every(p=>p.connected),'show clients ready');
  assert.equal(initial.roundFormat,'show-rounds');assert.equal(initial.roundIndex,0);
  alpha.send('GAME_SET_ROUND',{roundIndex:2});await ping(alpha,2001);
  assert.equal((await request(path+'/details')).data.room.roundIndex,0);
  let expectedA=0,expectedB=0;
  for(let round=0;round<3;round++){
   if(round)await action('GAME_SET_ROUND',{roundIndex:round},r=>r.roundIndex===round,'global round');
   await action('SELECT_GAME',{gameId:'clock'},r=>r.gameId==='clock'&&r.roundIndex===round,'select clock at global difficulty');
   const idx=host.events.length;host.send('GAME_START');
   const mem=await host.room(r=>r.gamePhase==='MEMORIZE'&&r.roundIndex===round,'clock memorize',35000,idx);
   const [h,m]=mem.game.scene.numbers,correct=mem.game.options.indexOf(h+'시 '+m+'분');
   assert.ok(correct>=0);
   const active=await host.room(r=>r.gamePhase==='ANSWERING'&&r.roundIndex===round,'clock answering',30000,idx);
   const payload={gameId:'clock',roundIndex:round,roundToken:active.roundToken};
   host.send('GAME_SET_ROUND',{roundIndex:2});alpha.send('GAME_ANSWER',{...payload,roundToken:'stale',choice:correct});
   await alpha.wait(e=>e.type==='ERROR'&&e.command==='GAME_ANSWER','stale answer denied');
   if(round===2){
    const late=(await request(path+'/join',{body:{teamName:teams[3],memberNames:[members[3]]}})).data;
    const lateClient=await ws(created.code,late.token);
    const lateState=await lateClient.room(r=>r.gamePhase==='ANSWERING','late team observes question');
    assert.ok(!lateState.eligibleTeamIds.includes(late.teamId));
    lateClient.send('GAME_ANSWER',{...payload,choice:correct});
    await lateClient.wait(e=>e.type==='ERROR'&&e.command==='GAME_ANSWER','late team cannot answer');
   }
   alpha.send('GAME_ANSWER',{...payload,choice:correct});
   if(mode==='game')host.send('GAME_ANSWER',{...payload,choice:correct});
   if(round!==1)beta.send('GAME_ANSWER',{...payload,choice:(correct+1)%active.game.options.length});
   const result=await host.room(r=>r.gamePhase==='REVEALED'&&r.roundIndex===round,'show score',30000,idx);
   expectedA+=[30,50,100][round];expectedB+=[-20,-30,-100][round];
   assert.equal(result.gameResults.find(p=>p.teamId===a.teamId).correct,true);
   assert.equal(result.gameResults.find(p=>p.teamId===b.teamId).choice,round===1?null:(correct+1)%active.game.options.length);
   assert.equal(stateOf(result,teams[1]).score,round===2?0:expectedA);
   assert.equal(stateOf(result,teams[2]).score,round===2?0:expectedB);
   assert.equal(result.scoresHidden,round===2);
   if(round===2)assert.equal(result.gameResults.find(p=>p.teamId===stateOf(result,teams[3]).teamId).eligible,false);
   const player=await beta.room(r=>r.gamePhase==='REVEALED'&&r.roundIndex===round,'player synced');
   assert.equal(stateOf(player,teams[1]).score,round===2?0:expectedA);
   assert.equal((await request(path+'/details')).data.room.participants.find(p=>p.teamId===b.teamId).score,round===2?0:expectedB);
   await action('GAME_TEAMS_REVEAL',{},r=>r.gamePhase==='TEAM_REVEAL','camera');
   await action('GAME_TEAMS_CONFIRM',{},r=>r.gamePhase==='TEAM_CONFIRMED','confirm');
   host.send('GAME_NEXT');await ping(host,2100+round);
   assert.equal((await request(path+'/details')).data.room.roundIndex,round);
   const ended=await action('GAME_END',{},r=>r.gameId===null&&r.roundIndex===round,'global round preserved');
   assert.ok(ended.scoredGames.includes('clock'));
   host.send('SELECT_GAME',{gameId:'clock'});await ping(host,2200+round);
   assert.equal((await request(path+'/details')).data.room.gameId,null,'played game cannot score twice');
   await action('SELECT_GAME',{gameId:'shapes'},r=>r.gameId==='shapes'&&r.roundIndex===round,'other game same difficulty');
   await action('GAME_END',{},r=>r.gameId===null&&r.roundIndex===round,'cancel other game retains global round');
  }
 });
 await record(prefix+'.final-ranking-and-camera',async()=>{
  alpha.send('GAME_COMPLETE');await ping(alpha,2301);assert.equal((await request(path+'/details')).data.room.finale,undefined);
  const camera=await action('GAME_COMPLETE',{},r=>r.finale==='camera','final camera');
  assert.equal(camera.rankings,undefined);assert.ok(camera.participants.every(p=>p.score===0));
  const ai=host.events.length;alpha.send('CAMERA_FRAME',{frame:'data:image/jpeg;base64,/9j/2Q=='});
  await host.wait(e=>e.type==='CAMERA_FRAME'&&e.roundToken===camera.roundToken,'final camera forwarding',10000,ai);
  alpha.send('GAME_RANK_REVEAL');await ping(alpha,2302);
  assert.equal((await request(path+'/details')).data.room.finale,'camera');
  const drum=await action('GAME_RANK_REVEAL',{},r=>r.finale==='drum','rank suspense');
  assert.equal(drum.finaleDeadline-drum.finaleAt,2460);assert.equal(drum.rankings,undefined);
  host.send('GAME_RANK_REVEAL');await ping(host,2303);
  const hidden=(await request(path+'/details')).data.room;assert.equal(hidden.rankings,undefined);assert.equal(hidden.finaleDeadline,drum.finaleDeadline);
  // Rejoin a valid token during suspense: no early disclosure, no timer restart.
  beta.close();beta=await ws(created.code,b.token);
  const reconnect=await beta.room(r=>r.finale==='drum','reconnect suspense');
  assert.equal(reconnect.finaleDeadline,drum.finaleDeadline);assert.equal(reconnect.rankings,undefined);
  const ranked=await host.room(r=>r.finale==='ranked','final ranking after deadline',16000);
  assert.ok(ranked.serverNow>=drum.finaleDeadline);
  assert.deepEqual(ranked.rankings.map(p=>[p.teamName,p.score,p.rank]),mode==='game'?[[teams[1],180,1],[teams[0],180,1],[teams[3],0,3],[teams[2],-150,4]]:[[teams[1],180,1],[teams[3],0,2],[teams[2],-150,3]]);
  await beta.room(r=>r.finale==='ranked'&&r.rankings?.length===ranked.rankings.length,'rank synced');
  const summary=(await request('/api/rooms')).data.rooms.find(r=>r.code===created.code);
  assert.equal(summary.rankings,undefined);
  await request('/api/admin/rooms/'+created.code+'/end',{body:{},token:admin});
 });
}

async function sixGameContract(mode,admin,plan='six-v1'){
 await record('worker.'+mode+(plan==='six-v1'?'.six-game-plan':'.random-six-game-plan'),async()=>{
  const created=(await request('/api/rooms',{token:admin,body:{title:'Synthetic six-game plan',roundFormat:'show-rounds',roundPlan:plan,roundGames:[['can-can']],mode,teamNames:['Host','Player'],memberRoster:['HOST','PLAYER'],...(mode==='game'?{hostTeam:'Host',hostMembers:['HOST']}:{})}})).data;
  const path='/api/rooms/'+created.code;
  const p=(await request(path+'/join',{body:{teamName:'Player',memberNames:['PLAYER']}})).data;
  const host=await ws(created.code,created.hostToken),player=await ws(created.code,p.token);
  const initial=await host.room(r=>r.hostConnected&&r.participants.every(x=>x.connected),'six-game room ready');
  assert.equal(initial.roundPlan,plan);assert.deepEqual(initial.roundCompleted,[0,0,0]);
  const random=plan==='six-random-v1';
  const selected=random?initial.roundGames[0][0]:'count-fish',rejected=random?initial.roundGames[1][0]:'clock';
  if(random){
   const expected=['count-fish','missing-card','dance-dance','fart-count','target','night-visitor','rice-thief','clock','stepping-stones','ringtone','sprint','watermelon-seeds','spot-difference','number-combo','balloon-pop','shapes','picture-puzzle','xylophone'];
   assert.ok(initial.roundGames.every(ids=>ids.length===6));
   assert.deepEqual(initial.roundGames.flat().sort(),expected.sort());
   const peer=await player.room(r=>r.roundPlan===plan,'player random assignment');
   assert.deepEqual(peer.roundGames,initial.roundGames);
   const details=(await request(path+'/details')).data.room;
   assert.deepEqual(details.roundGames,initial.roundGames);
  }
  const ping=async(client,nonce)=>{client.send('PING',{nonce});await client.wait(e=>e.type==='PONG'&&e.nonce===nonce,'six-game command barrier');};
  player.send('SELECT_GAME',{gameId:selected});await ping(player,3001);
  host.send('SELECT_GAME',{gameId:rejected});host.send('GAME_SET_ROUND',{roundIndex:1});host.send('GAME_COMPLETE');await ping(host,3002);
  const unchanged=await host.room(r=>r.roundPlan===plan,'initial room');
  assert.equal(unchanged.gameId,null);assert.equal((await request(path+'/details')).data.room.finale,undefined);
  const i=host.events.length;host.send('SELECT_GAME',{gameId:selected});
  await host.room(r=>r.gameId===selected&&r.roundIndex===0,'valid planned game',10000,i);
  const j=host.events.length;host.send('GAME_START');
  const intro=await host.room(r=>r.gamePhase==='INTRO','planned briefing',10000,j);
  assert.equal(intro.introSeconds,18.5);assert.ok(intro.endsAt-intro.serverNow>17000);
  await player.room(r=>r.gamePhase==='INTRO'&&r.roundPlan===plan,'player sees planned briefing');
  const k=host.events.length;host.send('GAME_END');
  await host.room(r=>r.gameId===null&&r.gamePhase==='WAITING'&&r.roundCompleted[0]===0,'unscored cancellation',10000,k);
  if(random){
   const final=await host.room(r=>r.gameId===null&&r.gamePhase==='WAITING','same plan after game');
   assert.deepEqual(final.roundGames,initial.roundGames);
  }
  await request('/api/admin/rooms/'+created.code+'/end',{body:{},token:admin});
 });
}

try {
  await record('worker.isolated-runtime-startup',async()=>{
    const init=spawnSync(process.execPath,[cli,'d1','execute','playroom-quality-db','--config',isolatedConfig,'--local','--file',join(root,'schema.sql'),'--persist-to',state],{cwd:root,env,timeout:60000,stdio:'pipe'});
    assert.equal(init.status,0,'isolated D1 initialization failed');
    await startWorker();
  });
  let admin;
  await record('worker.admin-authentication',async()=>{
    await request('/api/admin/login',{body:{password:'wrong-synthetic'},status:401});
    admin=(await request('/api/admin/login',{body:{password:'1234'}})).data.token;assert.ok(admin);
    await request('/api/admin/defaults',{status:401});
  });
  // Sequential scenarios share only this freshly created temporary database.
  await exercise('recreation',admin);
  await exercise('game',admin);
  await coldRestartContracts(admin);
  await Promise.all([showRoundContracts('recreation',admin),showRoundContracts('game',admin)]);
  await Promise.all([sixGameContract('recreation',admin),sixGameContract('game',admin)]);
  await Promise.all([sixGameContract('recreation',admin,'six-random-v1'),sixGameContract('game',admin,'six-random-v1')]);
  assert.deepEqual(results.map(x=>x.id).sort(),[...required].sort(),'all required contracts must execute exactly once');
} catch(error) {
  console.error('Worker E2E failed:',error.message);
  process.exitCode=1;
} finally {
  for(const socket of sockets)try{socket.close();}catch{}
  if(worker&&!closed(worker)){try{process.kill(process.platform==='win32'?worker.pid:-worker.pid,'SIGTERM');}catch{}await sleep(600);if(!closed(worker))try{process.kill(process.platform==='win32'?worker.pid:-worker.pid,'SIGKILL');}catch{}}
  mkdirSync(dirname(reportPath),{recursive:true});
  writeFileSync(reportPath,JSON.stringify({suite:'isolated-worker-e2e',commit:process.env.GITHUB_SHA||null,runId:process.env.GITHUB_RUN_ID||null,runAttempt:process.env.GITHUB_RUN_ATTEMPT||null,expected:required.length,executed:results.length,passed:results.filter(x=>x.status==='passed').length,failed:results.filter(x=>x.status==='failed').length,complete:results.length===required.length&&new Set(results.map(x=>x.id)).size===required.length&&required.every(id=>results.some(x=>x.id===id&&x.status==='passed')),results},null,2)+'\n');
  rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}

