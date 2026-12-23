import {studio} from './studio'
import {gpu} from './gate-camera'
import {world,plan,open} from './tasks'
export function cameraSession(id,level,seed,width=1280,height=800){
 const w=world(id,level,seed),op=plan(w)[0]
 const lab=studio(id,level,gpu(width,height),w),episode=open(w)
 let choice=null
 const frames=[]
 for(let t=0;t<=w.config.deadline;){
   const packet=episode.agent.observe();frames.push({tick:t,outcome:packet.outcome})
   if(packet.outcome!=='running')break
   const go=op&&op[0]===t
   if(go)choice={start:t,branch:op[1],duration:w.config.span[op[1]]}
   const receipt=episode.agent.execute({id:go?'act'+op[1]:'wait'})
   t=receipt.endTick
 }
 function pixels(t,mode='full',marked=false,simulateChoice=false){
  lab.mark(marked);lab.draw(w.sample(t),t,mode,w.config.cutoff,simulateChoice?choice:null);lab.mark(false)
  return lab.renderer.domElement
 }
 function img(t,mode,mime='image/jpeg'){
  lab.draw(w.sample(t),t,mode,w.config.cutoff,choice)
  return lab.renderer.domElement.toDataURL(mime,.92)
 }
 return {img,pixels,targetCount:lab.targetCount,frames,choice,cutoff:w.config.cutoff,config:w.config,close:()=>lab.dispose()}
}
