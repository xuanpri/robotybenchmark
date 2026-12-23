import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {world,open} from '../src/tasks.js'
import {fileURLToPath} from 'node:url'
const out=fileURLToPath(new URL('../evidence/',import.meta.url))
const load=file=>JSON.parse(readFileSync(out+file))
const summary=[]
for(const level of load('levels.json')){
 const dir='levels/'+level.id+'-'+level.level+'/',report=load(dir+'validation.json')
 const {rows}=report,cutoff=rows[0].config.cutoff
 const actions=new Map()
 for(const row of rows)for(const [t,k] of row.successful){
  const key=t+','+k,entry=actions.get(key)??{t,k,support:0}
  entry.support++;actions.set(key,entry)
 }
 const ranked=[...actions.values()].sort((a,b)=>b.support-a.support||a.t-b.t||a.k-b.k)
 const baseline={fixed:ranked[0],latest:ranked[0],immediate:ranked.find(a=>a.t===cutoff)??{t:cutoff,k:0},reobserve:null}
 const results={},pair=report.certificate?.members
 for(const [name,policy] of Object.entries(baseline)){
  const attempts=rows.map(row=>{
   const ep=open(world(level.id,level.level,row.config.seed))
   let t=null,k=null
   while(ep.agent.observe().outcome==='running'){
    const packet=ep.agent.observe()
    if(packet.tick>=cutoff)assert.deepEqual(packet.observation,{signal:null})
    if(policy&&packet.tick===policy.t){t=packet.tick;k=policy.k}
    ep.agent.execute({id:k===null?'wait':'act'+k})
   }
   return {seed:row.config.seed,start:t,choice:k,end:ep.agent.observe().tick,outcome:ep.agent.observe().outcome}
  })
  results[name]={wins:attempts.filter(a=>a.outcome==='success').length,attempts,
    certifiedPairJoint:pair?pair.every(i=>attempts[i].outcome==='success'):null}
  if(pair)assert.equal(results[name].certifiedPairJoint,false)
 }
 writeFileSync(out+dir+'baselines.json',JSON.stringify(results,null,2))
 summary.push({id:level.id,level:level.level,attempts:rows.length,certifiedPair:pair,
  wins:Object.fromEntries(Object.entries(results).map(([k,r])=>[k,r.wins]))})
}
writeFileSync(out+'baselines.json',JSON.stringify(summary,null,2))
console.log('Replayed',summary.reduce((n,r)=>n+r.attempts,0)*4,'baseline episodes')
