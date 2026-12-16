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
const stateOf=(room,team)=>room.participants.find(p=>p.teamName===team);
async function exercise(mode, admin) {
  const prefix='worker.'+mode;
  const members=['QA_HOST','QA_ALPHA','QA_BETA'];
  const teams=['Host Team','Alpha Team','Beta Team'];
  let created, a, b, host, alpha, beta, active, originalA;
  await record(prefix+'.room-create-auth',async()=>{
    await request('/api/rooms',{body:{},status:401});
    ({data:created}=await request('/api/rooms',{token:admin,body:{title:'Synthetic QA',mode,teamNames:teams,memberRoster:members,...(mode==='game'?{hostTeam:teams[0],hostMembers:[members[0]]}:{})}}));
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
    host.send('SELECT_GAME',{gameId:'clock'});
    for(const client of [host,alpha,beta])await client.room(r=>r.gameId==='clock'&&r.gamePhase==='WAITING','game selected');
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
    for(const client of [alpha,beta])await client.room(r=>r.gamePhase==='ANSWERING'&&r.roundToken===active.roundToken,'same answer round');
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
      const round=await host.room(r=>r.roundIndex===1&&r.gamePhase==='ANSWERING','second round answering',35000,before);
      const elapsed=round.endsAt-round.serverNow;assert.ok(elapsed>0);
      const [h,m]=round.game.scene.numbers;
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
try {
  await record('worker.isolated-runtime-startup',async()=>{
    const init=spawnSync(process.execPath,[cli,'d1','execute','playroom-quality-db','--config',isolatedConfig,'--local','--file',join(root,'schema.sql'),'--persist-to',state],{cwd:root,env,timeout:60000,stdio:'pipe'});
    assert.equal(init.status,0,'isolated D1 initialization failed');
    const port=await freePort();base='http://127.0.0.1:'+port;
    worker=spawn(process.execPath,[cli,'dev','--config',isolatedConfig,'--local','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--persist-to',state,'--show-interactive-dev-session','false'],{cwd:root,env,detached:process.platform!=='win32',stdio:'ignore'});
    let ready=false;const deadline=Date.now()+60000;
    while(Date.now()<deadline&&!closed(worker)){try{const r=await fetch(base+'/',{signal:AbortSignal.timeout(1500)});if(r.ok&&(await r.text()).includes('isolated QA fixture')){ready=true;break;}}catch{}await sleep(250);}
    assert.ok(ready,'local Worker did not start with isolated test assets');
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
  assert.deepEqual(results.map(x=>x.id).sort(),[...required].sort(),'all required contracts must execute exactly once');
} catch(error) {
  console.error('Worker E2E failed:',error.message);
  process.exitCode=1;
} finally {
  for(const socket of sockets)try{socket.close();}catch{}
  if(worker&&!closed(worker)){try{process.kill(process.platform==='win32'?worker.pid:-worker.pid,'SIGTERM');}catch{}await sleep(600);if(!closed(worker))try{process.kill(process.platform==='win32'?worker.pid:-worker.pid,'SIGKILL');}catch{}}
  mkdirSync(dirname(reportPath),{recursive:true});
  writeFileSync(reportPath,JSON.stringify({suite:'isolated-worker-e2e',commit:process.env.GITHUB_SHA||null,runId:process.env.GITHUB_RUN_ID||null,expected:required.length,executed:results.length,passed:results.filter(x=>x.status==='passed').length,failed:results.filter(x=>x.status==='failed').length,complete:results.length===required.length&&new Set(results.map(x=>x.id)).size===required.length&&required.every(id=>results.some(x=>x.id===id&&x.status==='passed')),results},null,2)+'\n');
  rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
