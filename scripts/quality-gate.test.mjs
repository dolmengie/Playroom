import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preserveContracts,validateManifest,validateReport,validateIdentity} from './quality-gate.mjs';
const manifest=JSON.parse(readFileSync(new URL('./quality-contracts.json',import.meta.url),'utf8'));
const report=()=>({suite:'isolated-worker-e2e',complete:true,expected:manifest.worker.length,executed:manifest.worker.length,passed:manifest.worker.length,failed:0,results:manifest.worker.map(id=>({id,status:'passed',durationMs:100}))});
test('quality.gate.valid',()=>validateReport(manifest,report()));
test('quality.gate.incomplete',()=>assert.throws(()=>validateReport(manifest,{...report(),complete:false})));
test('quality.gate.skipped',()=>{let r=report();r.results[0].status='skipped';assert.throws(()=>validateReport(manifest,r));});
test('quality.gate.failed',()=>{let r=report();r.failed=1;assert.throws(()=>validateReport(manifest,r));});
test('quality.gate.duplicate',()=>{let r=report();r.results[1]=r.results[0];assert.throws(()=>validateReport(manifest,r));});
test('quality.gate.missing',()=>{let r=report();r.results.pop();assert.throws(()=>validateReport(manifest,r));});
test('quality.gate.wrong-suite',()=>assert.throws(()=>validateReport(manifest,{...report(),suite:'wrong'})));
test('quality.gate.invalid-duration',()=>{let r=report();r.results[0].durationMs=-1;assert.throws(()=>validateReport(manifest,r));});
test('quality.gate.contracts-preserved',()=>preserveContracts({...manifest,worker:[...manifest.worker,'worker.new-contract']},manifest));
test('quality.gate.deletion-not-permitted',()=>assert.throws(()=>preserveContracts({...manifest,worker:[...manifest.worker.slice(1),'worker.replacement']},manifest),/removed contract/));
test('quality.gate.duplicate-contract',()=>assert.throws(()=>validateManifest({...manifest,worker:[...manifest.worker,manifest.worker[0]]})));
test('quality.gate.commit-and-run-identity',()=>validateIdentity({commit:'head',runId:'42'},{sha:'head',runId:'42'}));
test('quality.gate.stale-commit',()=>assert.throws(()=>validateIdentity({commit:'old',runId:'42'},{sha:'head',runId:'42'}),/wrong commit/));
test('quality.gate.stale-run',()=>assert.throws(()=>validateIdentity({commit:'head',runId:'old'},{sha:'head',runId:'42'}),/wrong run/));
test('quality.gate.missing-identity',()=>assert.throws(()=>validateIdentity({},{sha:'head',runId:'42'}),/wrong commit/));

// Additional bootstrap and exact-attempt regressions.
import './quality-gate-new-fixtures.mjs';
