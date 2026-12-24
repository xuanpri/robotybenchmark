import {T} from '../../assets/kit'
import {studio,device,frame} from '../sets-v4/scene'
import {dress,cartLoad,movingFittings} from './places'
import {replay,oracle} from '../sets-v4/runner'
const dev=device()
function probe(stage,targets){
 const fixtures=[];stage.updateWorldMatrix(true,true)
 stage.traverse(o=>{if(o.isMesh){const m=new T.Mesh(o.geometry,o.material);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.matrixWorld.copy(o.matrixWorld);fixtures.push(m)}})
 return (camera,i)=>{
  targets[i].updateWorldMatrix(true,true)
  const center=new T.Box3().setFromObject(targets[i]).getCenter(new T.Vector3()),d=center.sub(camera.position)
  const ray=new T.Raycaster(camera.position,d.clone().normalize(),0,d.length())
  return ray.intersectObjects(fixtures).slice(0,4).map(h=>{
   const b=new T.Box3().setFromObject(h.object),round=v=>v.toArray().map(n=>Math.round(n*100)/100)
   return [round(b.getCenter(new T.Vector3())),round(b.getSize(new T.Vector3()))]
  })
 }
}
export function trace(id,queries){
 const e=replay(id,0,oracle(id,0).plan),rig=studio(id,dev,{dress,cartLoad,movingFittings,probe})
 try{return queries.map(([t,i,eye])=>{rig.sync(frame(e,t));return [t,i,eye,rig.inspectRay(eye,i)]})}finally{rig.dispose()}
}
