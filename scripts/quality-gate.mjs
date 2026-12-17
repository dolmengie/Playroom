import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function validateManifest(manifest){
  assert.equal(manifest.schemaVersion,1,'unsupported contract schema');
  assert.ok(Array.isArray(manifest.worker)&&manifest.worker.length>=20,'minimum worker contract count');
  assert.ok(manifest.worker.every(id=>typeof id==='string'&&/^worker\.[a-z0-9.-]+$/.test(id)),'invalid contract id');
  assert.equal(new Set(manifest.worker).size,manifest.worker.length,'duplicate contract id');
}
export function preserveContracts(current,previous){
  validateManifest(current);validateManifest(previous);
  for(const id of previous.worker)assert.ok(current.worker.includes(id),'removed contract: '+id);
}
export function validateIdentity(report,{sha,runId}={}){
  if(sha)assert.equal(report.commit,sha,'wrong commit evidence');
  if(runId)assert.equal(report.runId,runId,'wrong run evidence');
}
export function validateReport(manifest,report){
  validateManifest(manifest);
  assert.equal(report.suite,'isolated-worker-e2e','wrong report suite');
  assert.equal(report.complete,true,'incomplete or unsuccessful run');
  assert.equal(report.expected,manifest.worker.length,'unexpected contract count');
  assert.equal(report.executed,manifest.worker.length,'not every contract executed');
  assert.equal(report.passed,manifest.worker.length,'not every contract passed');
  assert.equal(report.failed,0,'failed contracts');
  assert.ok(Array.isArray(report.results),'missing contract outcomes');
  assert.equal(report.results.length,manifest.worker.length,'wrong result count');
  assert.deepEqual(report.results.map(r=>r.id).sort(),[...manifest.worker].sort(),'missing, duplicate, or unexpected contract outcome');
  for(const result of report.results){assert.equal(result.status,'passed',result.id+' not passed');assert.ok(Number.isFinite(result.durationMs)&&result.durationMs>=0,result.id+' invalid duration');}
}
const json=p=>JSON.parse(readFileSync(p,'utf8'));
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const manifest=json(new URL('./quality-contracts.json',import.meta.url));
  const report=json(process.argv[2]||'quality-results/worker-e2e.json');
  validateReport(manifest,report);
  validateIdentity(report,{sha:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID});
  if(process.argv[3])preserveContracts(manifest,json(process.argv[3]));
  console.log('Quality gate passed:',manifest.worker.length,'unique required real-runtime contracts, none skipped.');
}
