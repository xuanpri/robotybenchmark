import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {root} from '../../tools/browser.mjs'
import {episode,oracle} from '../../embodied-v2/episode.js'
import {catalog,seeds} from '../../src/tasks.js'
const out=root+'trials/oven/'
function staged(id,level,seed,k){
 const e=episode(id,level,seed)
 assert.equal(e.step('execute0').accepted,false)
 for(const cmd of ['wait','prepare','route'+k])assert.ok(e.step(cmd).accepted)
 return e
}
for(const {id} of catalog.filter(x=>x.id==='oven'))for(const level of [1,2]){
 const key=id+'-'+level,dir=out+key+'/'
 mkdirSync(dir,{recursive:true})
 const worlds=[]
 for(const seed of seeds){
 const e=episode(id,level,seed),replayed=oracle(e),rows=[]
 if(replayed){const copy=episode(id,level,seed);assert.ok(oracle(copy));assert.deepEqual(copy.segments,e.segments)
  for(const seg of e.segments){const t=e.clock();const a=e.sample(seg.end);assert.deepEqual(a,e.sample(seg.end));assert.equal(e.clock(),t)}
 }
 for(let k=0;k<e.w.config.span.length;k++){
  const idle=staged(id,level,seed,k)
  while(idle.outcome()==='running'){
   const t=idle.clock()
   if(idle.legal().includes('execute'+k)){
    const branch=staged(id,level,seed,k);while(branch.clock()<t)branch.step('wait')
    const receipt=branch.step('execute'+k)
    assert.ok(receipt.accepted);rows.push([k,t,receipt.packet.outcome,receipt.endTick])
    assert.deepEqual(branch.sample(t).dynamics,idle.sample(t).dynamics)
   }
   idle.step('wait')
  }
 }
 const wins=rows.filter(row=>row[2]==='success').map(([k,t])=>k+'@'+t)
 assert.equal(replayed,wins.length>0,'Oracle completeness '+key+'/'+seed)
 worlds.push({seed,replayed,rows,wins})
 }
 const pairs=[]
 for(let i=0;i<worlds.length;i++)for(let j=i+1;j<worlds.length;j++){
  const a=worlds[i],b=worlds[j],shared=a.wins.filter(op=>b.wins.includes(op))
  if(a.wins.length&&b.wins.length)pairs.push({members:[i,j],shared})
 }
 const blindCandidate=pairs.find(p=>!p.shared.length)
 const old=JSON.parse(readFileSync(root+'evidence/levels/'+key+'/visual.json'))
 writeFileSync(dir+'headless.json',JSON.stringify({id,level,revision:2,legacy:old.status,worlds,pairs,blindCandidate,coverage:'All legal executions: forced initial wait + prepare; each selectable route; all legal wait lengths and terminal commands, including timeout.'},null,1))
 console.log(key,worlds.filter(w=>w.replayed).length+'/8',worlds.reduce((a,w)=>a+w.rows.length,0),'branches',blindCandidate?.members??'SHARED_TIMING')
}
