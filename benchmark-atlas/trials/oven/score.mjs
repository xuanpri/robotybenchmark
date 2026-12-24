import {episode} from '../../embodied-v2/episode.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=f=>JSON.parse(readFileSync(f+'.json')),scores=[]
for(const l of [1,2]){
 const h=read('oven-'+l+'/headless')
 for(const s of h.blindCandidate.members)for(const v of ['full','limited']){
  const id=[l,s,v].join('-'),records=[]
  function get(type,k){
   const r=read('api/'+id+'-'+type)
   assert.equal(r.returned,'gpt-6.2-sol')
   assert.equal(r.status,'completed')
   for(const [i,[t]] of r.sequence.entries()){
    const file='images/'+[l,s,k,t,v].join('-')+'.png'
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),r.hashes[i])
   }
   records.push(r.id);return r.decision
  }
  const k=l===1?0:get('route',0),t=get('time',k)
  assert.ok([0,1].includes(k)&&Number.isInteger(t)&&t>=5&&t<=29)
  const e=episode('oven',l,s),actions=['wait','prepare','route'+k,...Array(t-4).fill('wait'),'execute'+k]
  for(const a of actions){assert(e.legal().includes(a));assert(e.step(a).accepted)}
  const wins=h.worlds[s].wins,outcome=e.outcome()
  assert.equal(outcome==='success',wins.includes(k+'@'+t))
  const end=e.clock(),snap=e.sample(end),heat=k?snap.dynamics.secondary:snap.dynamics.u
  const row={id,l,s,v,k,t,end,outcome,heat,wins,actions,records}
  scores.push(row);console.log(id,k,t,end,outcome,heat.toFixed(3))
 }
}
writeFileSync('scores.json',JSON.stringify(scores,null,1))
