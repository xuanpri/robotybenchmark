import {check} from '../batches/places-v6/optics'
import {studio} from '../batches/places-v6/scene'
import {decorate} from './range'
export function score(eye,fov){
 const camera=cam=>{cam.position.set(...eye);cam.lookAt(0,.57,-.99);cam.fov=fov}
 return ['35-L1','35-L2'].map(id=>{
  const r=check(id,(id,renderer)=>studio(id,renderer,camera,p=>decorate(p,id),true))
  return {id,min:Math.min(...r.rows.flatMap(x=>x.fullEach)),total:Math.min(...r.rows.map(x=>x.full)),change:r.change,boundary:r.boundary,onset:r.onset}
 })
}
