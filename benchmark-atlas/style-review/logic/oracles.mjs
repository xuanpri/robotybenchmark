import {readFileSync,writeFileSync} from 'node:fs'
import {replay as runNew,caption} from '../../batches/completion/runner.js'
import {replay,oracle} from '../../batches/places-v6/runner.js'
import {episode,oracle as original} from '../../embodied-v2/episode.js'
import {oracle as cook,labels} from '../../batches/sets-v4/kitchen-kernel.js'
import {label} from '../../batches/sets-v4/rules.js'
import {legacyCaption} from './captions.js'
const json=f=>JSON.parse(readFileSync(f)),next=json('batches/completion/published.json')
const out={}
for(const {id,legacy} of json('collection/inventory.json')){
 const l=+id.at(-1)
 out[id]=Array.from({length:8},(_,seed)=>{
  let e,mode,records,status,name
  if(legacy){
   e=episode(legacy,l,seed);original(e);records=e.segments;status=e.outcome();name=a=>legacyCaption(legacy,a)
  }else if(id.startsWith('04-')){
   e=cook(l,seed);records=e.records;status=e.outcome();name=a=>labels[a]
  }else{
   e=next[id]?runNew(id,seed):replay(id,seed,oracle(id,seed).plan)
   records=e.history;status=e.state().status||e.state().outcome
   name=a=>next[id]?caption(e.w,a):id.startsWith('46-')&&a==='walk'?'移至备片槽':label(id,a)
  }
  const plan=records.map(r=>{const a=r.a&&typeof r.a==='string'?r.a:r.action??r.id
   return [r.start??r.before.t,a,name(a)]})
  return {seed,status,plan,...(legacy==='fire'?{smoke:Array.from({length:4*e.clock()+1},(_,k)=>e.sample(k/4).dynamics.smoke)}:{})}
 })
}
writeFileSync('style-review/logic/oracles.json',JSON.stringify(out))
const worlds=Object.values(out).flat()
console.log(worlds.length,worlds.filter(r=>r.status==='success').length,'oracle successes')
