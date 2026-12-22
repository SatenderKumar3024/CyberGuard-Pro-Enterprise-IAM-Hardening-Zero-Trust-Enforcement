import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {review,applicable} from '../docs/skills/cyberguard/review.mjs';

for(const provider of ['AWS','Azure']){
  for(const [kind,count] of [['human',6],['workload',6],['agent',9]]){
    test(provider+' '+kind,()=>{
      const record={kind,provider};
      assert.equal(review(record).unknown,count);
      assert.equal(review(record).verdict,'REVIEW');
      for(const {id} of applicable(kind)) record[id]=true;
      assert.equal(review(record).verdict,'CHECKS MET');
      for(const {id} of applicable(kind)){
        assert.equal(review({...record,[id]:false}).verdict,'BLOCK');
        assert.equal(review({...record,[id]:null}).verdict,'REVIEW');
        assert.throws(()=>review({...record,[id]:'true'}));
      }
    });
  }
}
test('rejects unknown, malformed and irrelevant evidence',()=>{
  for(const value of [null,[],{}, {kind:'agent',provider:'other'},
    {kind:'bot',provider:'AWS'},{kind:'human',provider:'AWS',tools:true},
    {kind:'agent',provider:'Azure',token:'secret'}]) assert.throws(()=>review(value));
});
test('machine checks and human checks stay separate',()=>{
  assert.deepEqual(applicable('workload').map(r=>r.id),['owner','scoped','temporary','logged','dedicated','bound']);
  assert.ok(applicable('agent').some(r=>r.id==='approval'));
  assert.ok(applicable('human').some(r=>r.id==='mfa'));
});
test('example stops automation and invalid files fail closed',()=>{
  const run=file=>spawnSync(process.execPath,['docs/skills/cyberguard/cli.mjs',file],{encoding:'utf8'});
  const result=run('docs/skills/cyberguard/example.json');
  assert.equal(result.status,2);
  assert.equal(JSON.parse(result.stdout).gaps,3);
  assert.equal(run('package.json').status,1);
});

import {parseEvidence} from '../docs/skills/cyberguard/review.mjs';
test('evidence parser rejects ambiguous, oversized and malformed files',()=>{
  const valid='{"provider":"AWS","kind":"agent","tools":false}';
  assert.equal(parseEvidence(Buffer.from(valid)).tools,false);
  for(const raw of [valid.replace('false','false,"tools":true'),
      valid.replace('false','false,"t\\u006fols":true'),
      valid+' '.repeat(16384),valid+'{}','[]','null']){
    assert.throws(()=>parseEvidence(Buffer.from(raw)));
  }
  assert.throws(()=>parseEvidence(Buffer.from([0xff])));
});
test('provider-specific evidence includes all applicable safeguards',()=>{
  for(const provider of ['AWS','Azure']){
    for(const kind of ['human','agent','workload']){
      const checks=review({kind,provider}).results;
      assert.ok(checks.every(x=>x.evidence?.length>20));
      assert.match(checks.find(x=>x.id==='logged').evidence,provider==='AWS'?/CloudTrail/:/Activity Log/);
    }
  }
});
