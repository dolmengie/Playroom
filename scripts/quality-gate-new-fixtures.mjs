import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {validateIdentity,validateReport,preserveContracts,validateBootstrapFloor} from './quality-gate.mjs';
const full=JSON.parse(readFileSync(new URL('./quality-contracts.json',import.meta.url)));
const floor=JSON.parse(readFileSync(new URL('./quality-contracts-bootstrap-floor.json',import.meta.url)));
const report=m=>({suite:'isolated-worker-e2e',complete:true,expected:m.worker.length,executed:m.worker.length,passed:m.worker.length,failed:0,results:m.worker.map(id=>({id,status:'passed',durationMs:1}))});
const expected={sha:'a'.repeat(40),runId:'42',runAttempt:'2',ci:true};
const identity={commit:expected.sha,runId:'42',runAttempt:'2'};
test('same run stale attempt is rejected',()=>assert.throws(()=>validateIdentity({...identity,runAttempt:'1'},expected),/attempt/));
test('exact current attempt is accepted',()=>validateIdentity(identity,expected));
test('CI missing expected commit is rejected',()=>assert.throws(()=>validateIdentity(identity,{...expected,sha:undefined}),/commit/));
test('CI missing expected run is rejected',()=>assert.throws(()=>validateIdentity(identity,{...expected,runId:undefined}),/run/));
test('CI missing expected attempt is rejected',()=>assert.throws(()=>validateIdentity(identity,{...expected,runAttempt:undefined}),/attempt/));
test('CI malformed expected attempt is rejected',()=>assert.throws(()=>validateIdentity({...identity,runAttempt:'0'},{...expected,runAttempt:'0'}),/attempt/));
test('CI malformed SHA and run rejected',()=>{assert.throws(()=>validateIdentity({...identity,commit:'head'},{...expected,sha:'head'}),/commit/);assert.throws(()=>validateIdentity({...identity,runId:'x'},{...expected,runId:'x'}),/run/);});
test('CI missing report attempt rejected',()=>assert.throws(()=>validateIdentity({...identity,runAttempt:undefined},expected),/attempt/));
test('local report may omit CI identity',()=>validateIdentity({},{}));
test('bootstrap refuses shrinking 26 to original 20',()=>{const m={...full,worker:floor.worker.slice(0,20)};assert.throws(()=>validateReport(m,report(m)),/removed contract/);});
test('bootstrap refuses same-count replacement',()=>{const m={...full,worker:[...full.worker.slice(1),'worker.replacement']};assert.throws(()=>validateReport(m,report(m)),/removed contract/);});
test('future extension with additional IDs passes',()=>{const m={...full,worker:[...full.worker,'worker.future']};validateReport(m,report(m));preserveContracts(m,full);});
test('previous larger manifest protects subsequent addition',()=>{const previous={...full,worker:[...full.worker,'worker.future']};assert.throws(()=>preserveContracts(full,previous),/removed contract/);});

test('immutable floor rejects coordinated same-size substitution',()=>{const m={...floor,worker:[...floor.worker.slice(1),'worker.replacement']};assert.throws(()=>validateBootstrapFloor(m),/floor changed/);});
test('immutable floor rejects truncation',()=>assert.throws(()=>validateBootstrapFloor({...floor,worker:floor.worker.slice(0,20)}),/floor changed/));
test('immutable floor accepts exact original IDs regardless of ordering',()=>validateBootstrapFloor({...floor,worker:[...floor.worker].reverse()}));

test('immutable floor refuses appended IDs while current manifest may expand',()=>{assert.throws(()=>validateBootstrapFloor({...floor,worker:[...floor.worker,'worker.extension']}),/floor changed/);validateReport(full,report(full));preserveContracts(full,floor);});

test('real CLI enforces exact CI attempt and complete expected environment',()=>{
 const dir=mkdtempSync(join(tmpdir(),'quality-gate-cli-'));
 try{
  const file=join(dir,'report.json');writeFileSync(file,JSON.stringify({...report(full),...identity}));
  const baseEnv={...process.env,GITHUB_ACTIONS:'true',GITHUB_SHA:expected.sha,GITHUB_RUN_ID:expected.runId,GITHUB_RUN_ATTEMPT:expected.runAttempt};
  const cli=fileURLToPath(new URL('./quality-gate.mjs',import.meta.url));
  const run=env=>spawnSync(process.execPath,[cli,file],{env,encoding:'utf8'});
  assert.equal(run(baseEnv).status,0);
  const stale=run({...baseEnv,GITHUB_RUN_ATTEMPT:'3'});assert.notEqual(stale.status,0);assert.match(stale.stderr,/wrong run attempt/);
  for(const key of ['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT']){const env={...baseEnv};delete env[key];assert.notEqual(run(env).status,0,key+' missing');}
  const local={...baseEnv,GITHUB_ACTIONS:'false'};for(const key of ['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT'])delete local[key];assert.equal(run(local).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

