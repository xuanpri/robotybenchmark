import {openWorld} from '../../benchmark-stage2/src/profiles'
import {schedule} from '../../benchmark-stage2/src/model'
import {gateLab,lens,v} from './gate-camera'
import {patrolLab} from './patrol-camera'
export function legacyController(bundle,member,renderer){
 const {context,latents}=bundle.pair,s=schedule(context),i=member%2,gate=context.template==='gate'
 const ep=openWorld(context,latents[i],'full'),cam=lens(v(15,17,-28),v(0,2,-8),53)
 let debug=false
 const lab=gate?gateLab({render(scene,camera){renderer.render(scene,debug?cam:camera)}}):patrolLab(renderer,context.layout==='westbound')
 function snapshot(){const trace=ep.inspect();return {tick:trace.current.tick,outcome:trace.current.outcome,state:trace.state}}
 return {config:{cutoff:s.cutoff,deadline:s.deadline,actions:[gate?'出发':'穿过气闸']},snapshot,
  step(commit){
   const t=ep.agent.observe().tick
   ep.agent.execute({id:t<s.cutoff?s.setup[t/s.stride].id:commit?s.commitment:'wait'})
   return snapshot()
  },draw(frame,mode){
    if(gate){lab.set(frame.state.openRatio??0,frame.state.glass!=='TRANSPARENT',frame.state.gateProgress);debug=mode==='debug';lab.draw(mode==='debug'?'full':mode)}
    else{lab.set(frame.state);lab.draw(mode)}
  },oracle:bundle.members[i].feasibleStarts[0],dispose(){renderer.dispose();renderer.forceContextLoss()}}
}
