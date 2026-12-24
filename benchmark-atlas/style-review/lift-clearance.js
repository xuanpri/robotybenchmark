import {T} from '../assets/kit'
import {rig} from '../batches/completion/scene'
import {replay} from '../batches/completion/runner'
import {device} from '../batches/sets-v4/scene'
const renderer=device()
export function inspect(id){
 const e=replay(id,0),closest={gap:Infinity},intersections=[]
 const r=rig(e,renderer,(_sample,{scene,sync})=>{
  const meters=[0,1].map(i=>new T.Box3().setFromObject(scene.getObjectByName('lift-meter-'+i)))
  const cargo=[0,1].map(i=>scene.getObjectByName('lift-cargo-'+i))
  for(let tick=0;tick<=e.state().t*100;tick++){
   sync(tick/100)
   cargo.forEach((load,i)=>{
    const b=new T.Box3().setFromObject(load)
    meters.forEach((m,j)=>{
     const delta=['x','y','z'].map(k=>Math.max(0,b.min[k]-m.max[k],m.min[k]-b.max[k]))
     const gap=Math.hypot(...delta)
     if(gap<closest.gap)Object.assign(closest,{gap,t:tick/100,cargo:i,meter:j})
     if(b.intersectsBox(m))intersections.push({tick,i,j})
    })
   })
  }
 })
 r.dispose()
 return {id,seed:0,hz:100,closest,intersections}
}
