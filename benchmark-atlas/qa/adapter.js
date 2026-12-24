import entries from '../collection/inventory.json'
import published from '../batches/completion/published.json'
import {session as complete,solution,caption} from '../batches/completion/runner'
import {session as set,oracle} from '../batches/places-v6/runner'
import {label} from '../batches/sets-v4/rules'
import {episode,oracle as first} from '../embodied-v2/episode'
import {episode as stall,oracle as cook,labels} from '../batches/sets-v4/kitchen-kernel'
import {legacyCaption} from '../style-review/logic/captions'
export function open(id,seed){
 const level=+id.at(-1),old=entries.find(x=>x.id===id).legacy
 const kind=old?'legacy':id.startsWith('04-')?'stall':published[id]?'completion':'sets'
 const e=old?episode(old,level,seed):kind==='stall'?stall(level,seed):kind==='completion'?complete(id,seed):set(id,seed)
 const status=()=>e.outcome?e.outcome():e.state().status??e.state().outcome
 const clock=()=>e.clock?e.clock():e.state().t
 const name=a=>old?legacyCaption(old,a):kind==='stall'?labels[a]:kind==='completion'?caption(e.w,a):id.startsWith('46-')&&a==='walk'?'移至备片槽':label(id,a)
 function plan(){
  if(old){const c=episode(old,level,seed);first(c);return c.segments.map(r=>r.action)}
  if(kind==='stall')return cook(level,seed).records.map(r=>r.id)
  return kind==='completion'?solution(e.w):oracle(id,seed).plan
 }
 const actions=()=>status()==='running'?(e.legal??e.actions)():[]
 function step(a){if(!actions().includes(a)||!e.step(a).accepted)throw Error([id,seed,a])}
 return {e,old,kind,level,step,actions,clock,status,name,plan}
}
