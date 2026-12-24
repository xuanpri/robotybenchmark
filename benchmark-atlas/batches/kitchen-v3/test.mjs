import assert from 'node:assert/strict'
import {episode,replay,oracle,levels,seeds} from './kernel.js'
for(const l of levels)for(const seed of seeds){
 const e=oracle(l,seed)
 const chain=e.records.map(r=>r.id)
 for(let i=0;i<=chain.length;i++){
  const partial=replay(l,seed,chain.slice(0,i)),t=partial.clock()
  assert.deepEqual(partial.sample(),e.sample(t),'A future action changed a previously rendered state')
  assert.equal(partial.clock(),t)
 }
 const slowFirst=chain.map(a=>a==='left'?'right':a==='right'?'left':a)
 assert.notEqual(replay(l,seed,slowFirst).outcome(),'success')
 if(l===2)assert.notEqual(replay(l,seed,chain.filter(a=>a!=='wait')).outcome(),'success')
 const init=episode(l,seed);assert.equal(init.step('plate').accepted,false);assert.equal(init.clock(),0)
}
console.log('16 worlds: immutable historical samples, successful Oracle replay, wrong order, early service and illegal-action checks passed.')
