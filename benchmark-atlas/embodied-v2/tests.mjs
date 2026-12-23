import test from 'node:test'
import assert from 'node:assert/strict'
import {episode,oracle} from './episode.js'
import {catalog} from '../src/tasks.js'
for(const {id} of catalog)for(const level of [1,2])test(id+'-'+level+' controlled trajectory and action legality',()=>{
 const e=episode(id,level,0)
 assert.equal(e.step('execute0').accepted,false);assert.equal(e.clock(),0)
 assert.ok(oracle(e));assert.equal(e.outcome(),'success')
 const end=e.clock();let previous=e.sample(0)
 for(let i=1;i<=end*4;i++){
  const now=e.sample(i/4);assert.equal(now.seconds,i/4)
  assert.deepEqual(now,e.sample(i/4));assert.equal(e.clock(),end)
  assert.ok(now.body.p.every(Number.isFinite));const distance=Math.hypot(...now.body.p.map((v,i)=>v-previous.body.p[i]))
  assert.ok(distance<1.7,'body discontinuity at '+now.tick)
  previous=now
 }
 assert.throws(()=>e.step('wait'));assert.throws(()=>e.sample(end+.25))
})
test('opposite train routes require distinct platforms and travel times',()=>{
 const open=k=>{const e=episode('train',2,0);for(const id of ['wait','prepare','route'+k])e.step(id);return e}
 const a=open(0),b=open(1);assert.ok(a.clock()<b.clock());assert.ok(a.sample(a.clock()).body.p[2]*b.sample(b.clock()).body.p[2]<0);assert.equal(b.step('execute0').accepted,false)
})
test('loaded cart moves with the selected route and receiver respects its travel rate',()=>{
 for(const id of ['clean','ball']){const e=episode(id,2,0);oracle(e)
 const op=e.segments.at(-1);assert.ok(op.action.startsWith('execute'))
 if(id==='clean'){assert.notDeepEqual(op.a.cart,op.b.cart);assert.equal(op.b.cart[0],op.b.p[0])}
 else{assert.notEqual(op.a.cup,op.b.cup);assert.ok(Math.abs(op.b.cup-op.a.cup)<=.5*(op.end-op.start))}
 }
})
