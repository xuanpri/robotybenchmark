// Independent geometric diagnostic. Two centre rays complement the all-pixel certificate.
import {T,group} from '../../assets/kit'
import {buildGround} from './grounds'
import {oracle,replay} from './runner'
import {pose,targetBase,source} from './interaction'
import {dominoPoint} from './geography'
export function trace(id){
 const e=replay(id,0,oracle(id,0).plan),p=e.p,scene=new T.Scene(),stage=group(scene);buildGround(stage,p.kind);stage.updateMatrixWorld(true)
 const choice=e.history.find(r=>!['observe','walk','wait'].includes(r.a))
 return [1,choice.before.t].map(t=>{const f=pose(e,t),eye=new T.Vector3(f.base[0],1.55+f.base[1],f.base[2])
  return {t,rays:[0,1].map(i=>{
   const loc=p.kind==='domino'?dominoPoint(i,Math.max(0,Math.min(13,Math.round((t-1)/(p.arrivals[i]-1)*8+2)))):source(p,i,t)
   const aim=new T.Vector3(...loc);aim.y+=.16
   const delta=aim.clone().sub(eye),len=delta.length(),ray=new T.Raycaster(eye,delta.normalize(),0,len-.03)
   const hit=ray.intersectObject(stage,true).find(h=>!(h.object.material.transparent&&h.object.material.opacity<.7))
   return {target:i,eye:eye.toArray(),point:aim.toArray(),hit:hit?hit.point.toArray():null}
  })}
 })
}
