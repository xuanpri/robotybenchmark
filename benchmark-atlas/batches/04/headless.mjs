import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {levels,seeds,enumerate,oracle} from './kernel.js'
for(const level of levels){
 const worlds=seeds.map(seed=>{
  const w=enumerate(level,seed),e=oracle(level,seed);assert.equal(e.outcome(),'success')
  assert.ok(w.wins.some(p=>p.join('/')===e.records.map(r=>r.id).join('/')))
  return {...w,oracle:e.records,firstChoices:[...new Set(w.wins.map(p=>p.find(a=>a==='left'||a==='right')))]}
 })
 const intersect=(a,b)=>a.filter(x=>b.includes(x))
 const sets=worlds.map(w=>w.wins.map(p=>p.join('/')))
 const pairs=worlds.flatMap((a,i)=>worlds.slice(i+1).map(b=>({members:[a.seed,b.seed],sharedPlans:intersect(sets[i],sets[b.seed]),sharedFirst:intersect(a.firstChoices,b.firstChoices)})))
 const pair=pairs.find(p=>!p.sharedPlans.length)
 const dir=new URL('evidence/04-L'+level+'/',import.meta.url);mkdirSync(dir,{recursive:true})
 writeFileSync(new URL('branches.json',dir),JSON.stringify({worlds,pairs,pair,allSeedFixed:sets.reduce(intersect)})+'\n')
 console.log(level,worlds.map(w=>[w.seed,w.nodes.length,w.wins.length]),pair)
}
