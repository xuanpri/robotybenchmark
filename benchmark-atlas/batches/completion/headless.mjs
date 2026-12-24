import {replay,batches,duration} from './runner.js'
import {writeFileSync} from 'node:fs'
const rows=[]
for(const site of batches.flat())for(const level of ['L1','L2'])for(let seed=0;seed<8;seed++){
 const id=site+'-'+level
 try{
  const e=replay(id,seed)
  for(const h of e.history){
   if(h.after.t-h.before.t!==duration(e.w,h.before,h.a))throw Error(id+' action duration mismatch')
  }
  rows.push({id,seed,plan:e.history.map(h=>h.a),end:e.state().t,outcome:e.state().status})
 }catch(err){console.log(err.message);rows.push({id,seed,outcome:'failed'})}
}
writeFileSync(new URL('checks/oracles.json',import.meta.url),JSON.stringify(rows))
console.log(rows.filter(r=>r.outcome==='success').length+'/'+rows.length)
if(rows.some(r=>r.outcome!=='success'))process.exitCode=1
