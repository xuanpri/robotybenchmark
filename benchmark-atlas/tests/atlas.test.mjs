import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {catalog,world,open,plan,seeds} from '../src/tasks.js'
import {bundle,root} from '../tools/browser.mjs'
const read=path=>JSON.parse(readFileSync(root+path))
const levels=read('evidence/levels.json')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
function replay(w,op){
 const ep=open(w),packets=[ep.agent.observe()],steps=[]
 while(ep.agent.observe().outcome==='running'){
  const command=ep.agent.observe().tick===op?.[0]?'act'+op[1]:'wait'
  const receipt=ep.agent.execute({id:command})
  steps.push(receipt);packets.push(receipt.packet)
 }
 return {packets,steps,outcome:packets.at(-1).outcome}
}
for(const row of levels)test(row.id+' L'+row.level+' manifests, public boundary and oracle replay',()=>{
 const dir='evidence/levels/'+row.id+'-'+row.level+'/'
 const report=read(dir+'validation.json')
 assert.deepEqual(report.rows.map(r=>r.config.seed),seeds)
 for(const member of report.rows){
  const w=world(row.id,row.level,member.config.seed)
  assert.deepEqual(w.config,member.config)
  assert.deepEqual(plan(w),member.successful)
  assert.equal(replay(w,member.oracle).outcome,'success')
  if(member.witness)assert.equal(replay(w,member.witness).outcome,'success')
 }
 const w=world(row.id,row.level,row.seed),ep=open(w)
 // A rejected commitment at reset has no timing or history side effect.
 assert.equal(ep.agent.execute({id:'act0'}).accepted,false)
 assert.equal(ep.agent.observe().tick,0)
 while(ep.agent.observe().tick<w.config.cutoff)ep.agent.execute({id:'wait'})
 const publicView=ep.captureView()
 publicView.observation.signal='mutation'
 assert.deepEqual(ep.agent.observe().observation,{signal:null})
 assert.deepEqual(ep.captureView().observation,{signal:null})
 assert.equal(ep.agent.observe().tick,w.config.cutoff)
 assert.deepEqual(replay(w,row.oracle),read(dir+'oracle.json'))
 if(row.certificate){
  const [a,b]=row.certificate.map(i=>report.rows[i].successful)
  assert.ok(a.length&&b.length)
  assert.ok(!a.some(x=>b.some(y=>x[0]===y[0]&&x[1]===y[1])))
  for(const result of Object.values(read(dir+'baselines.json')))assert.equal(result.certifiedPairJoint,false)
 }
})
test('collection contains ten semantic settings and all twenty playable levels',()=>{
 const c=read('config/collection.json')
 assert.equal(c.templates.length,10)
 assert.deepEqual(c.templates,catalog.map(r=>r.id))
 assert.equal(new Set(levels.map(r=>r.id+'-'+r.level)).size,20)
 assert.deepEqual(levels.map(r=>[r.id,r.level]),c.templates.flatMap(id=>c.levels.map(l=>[id,l])))
 assert.throws(()=>world('unknown',1,0),RangeError)
 assert.throws(()=>world('ball',3,0),RangeError)
 assert.throws(()=>world('dock',1,-1),RangeError)
})
test('cleaning and ventilation controls retain their failed history tests',()=>{
 const c=read('evidence/levels/clean-1/validation.json')
 assert.equal(c.certificate,null);assert.ok(c.candidates.every(p=>p.reasons.includes('SHARED_POLICY')))
 const f=read('evidence/levels/fire-2/validation.json')
 assert.equal(f.certificate,null);assert.ok(f.candidates.every(p=>p.reasons.includes('NO_HISTORY_WITNESS')))
})
test('Stage 2B frozen protocol and reports bind to the development evidence',async()=>{
 const lock=read('evidence/calibration/lock.json')
 assert.equal(hash(await bundle('certify.js','Cert')),lock.digest)
 assert.equal(hash(readFileSync(root+'evidence/calibration/dev.json')),lock.devEvidence)
 const seen=new Set()
 for(const [split,count] of [['dev',15],['frozen',8]]){
  const run=read('evidence/calibration/'+split+'.json')
  assert.equal(run.digest,lock.digest);assert.equal(run.pairs.length,count)
  for(const p of run.pairs){
   assert.ok(!seen.has(p.pairId));seen.add(p.pairId);assert.equal(p.split,split)
   assert.equal(p.status,'VISUAL_VALIDATED');assert.deepEqual(p.reasons,[])
   assert.ok(p.frames.some(([a,b])=>!a.hidden&&a.limited!==b.limited))
   assert.ok(p.frames.some(([a,b])=>a.hidden&&a.full!==b.full))
   for(const [a,b] of p.frames)if(a.hidden)assert.equal(a.limited,b.limited)
  }
 }
})
test('new visual reports match the release source, selected pair and public packet grid',async()=>{
 const digest=hash(await bundle('visual-level.js','Audit'))
 for(const row of levels){
  const dir='evidence/levels/'+row.id+'-'+row.level+'/'
  const r=read(dir+'visual.json'),h=read(dir+'validation.json')
  assert.equal(r.source,digest,row.id)
  assert.deepEqual(r.members??null,row.certificate)
  if(!row.certificate){assert.equal(r.status,'INTERACTIVE');continue}
  for(const [j,i] of r.members.entries()){
   assert.deepEqual(r.frames.filter(f=>f.members[j]).map(f=>f.tick),h.rows[i].full.filter(p=>p.outcome==='running').map(p=>p.tick))
  }
  if(r.status==='VISUAL_VALIDATED'){
   assert.deepEqual(r.reasons,[]);assert.ok(r.imageWitnesses.every(w=>w.outcome==='success'));assert.deepEqual(r.hiddenChanges,[true,true])
   for(const f of r.frames)for(const member of f.members.filter(Boolean)){
    assert.ok(member.targets.every(n=>n>=12));assert.ok(member.fullMask>=32)
    if(f.tick>=h.rows[0].config.cutoff)assert.equal(member.limitedMask,0)
   }
  }else assert.ok(r.reasons.length)
 }
})
