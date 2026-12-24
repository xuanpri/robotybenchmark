// Research harness selects a world and eye, then hands only this capability to the policy.
import {session} from './runner'
import {studio,device,frame} from './scene'
import {agent,read} from './sensor'
export function openPolicy(id,seed,eye='limited'){
 if(!['full','limited'].includes(eye))throw RangeError('Unknown eye')
 const e=session(id,seed),dev=device(),rig=studio(id,dev),limited=agent(e,rig)
 function observe(){if(eye==='limited')return limited.observe();rig.sync(frame(e));return read(rig,'full')}
 return {observe,actions:()=>e.actions(),execute(a){
  if(eye==='limited')return limited.execute(a)
  const receipt=e.step(a);return {accepted:receipt.accepted,outcome:e.state().outcome,image:observe()}
 },close(){rig.dispose();dev.dispose();dev.forceContextLoss()}}
}
