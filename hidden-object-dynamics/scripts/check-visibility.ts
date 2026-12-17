import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { createBoard } from '../src/scene'
import { variants,calibration,longCalibration,makeRun,radius,slots,catcherSpeed } from '../src/layout'

// The orthographic camera looks straight down. Test the centre and a ring
// just inside the silhouette against the actual meshes, including the bin.
export function checkVisibility(extended=false,index=-1){
  const variant=variants[index]
  const {scene,ball,bin,position,front}=createBoard(document.createElement('canvas'),1400,extended,variant)
  scene.updateMatrixWorld(true)
  const parts:{mesh:Mesh,bounds:Box3}[]=[]
  scene.traverse(obj=>{
    if(obj instanceof Mesh && obj!==ball) parts.push({mesh:obj,bounds:new Box3().setFromObject(obj)})
  })
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const samples=[new Vector3(0,radius,0)]
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    samples.push(new Vector3(Math.cos(a),.1,Math.sin(a)).normalize().multiplyScalar(radius))
  }
  let count=0
  const speeds=extended ? [...longCalibration,4.4,8] : calibration
  for(const [index,speed] of speeds.entries()){
    const run=makeRun(speed,extended,variant)
    const slot=run.slot
    if((!extended && slot!==[0,2,1,3][index]) || run.splits[0]>run.arrival*.22) throw Error('Unreachable slot')
    const viewRay=new Raycaster()
    let visible=Infinity
    for(let tick=0;tick<=Math.ceil(run.arrival*120);tick++){
      const t=Math.min(run.arrival,tick/120)
      count++
      position({ball:run.at(t),catcher:slots[slot],target:true,lower:0})
      bin.updateMatrixWorld(true)
      if(t>=run.first+.15 && t<run.first+.15+1/120){
        viewRay.set(front.position,ball.position.clone().sub(front.position).normalize())
        viewRay.far=front.position.distanceTo(ball.position)-radius
        if(parts.some(({mesh,bounds})=>viewRay.ray.intersectsBox(bounds) && viewRay.intersectObject(mesh,false).length)) throw Error("Missing left-right cue "+slot)
      }
      if(t>=run.second && t<visible){
        for(const sample of samples){
          const point=ball.position.clone().add(new Vector3(sample.x,sample.z,0))
          viewRay.set(front.position,point.clone().sub(front.position).normalize())
          viewRay.far=front.position.distanceTo(point)-radius
          if(!parts.some(({mesh,bounds})=>mesh.parent!==bin && viewRay.ray.intersectsBox(bounds) && viewRay.intersectObject(mesh,false).length)){
            visible=t
            break
          }
        }
      }
      for(const {mesh,bounds} of parts){
        if(mesh.parent===bin) bounds.setFromObject(mesh)
        if(bounds.max.y<ball.position.y || (
          ball.position.x<bounds.min.x-radius || ball.position.x>bounds.max.x+radius ||
          ball.position.z<bounds.min.z-radius || ball.position.z>bounds.max.z+radius)) continue
        for(const sample of samples){
          ray.ray.origin.copy(ball.position).add(sample)
          ray.far = 22-ray.ray.origin.y
          ray.ray.origin.y = 22
          if(ray.ray.intersectsBox(bounds) && ray.intersectObject(mesh,false).length)
            throw new Error('Top obstruction at slot '+slot+', tick '+tick+' by '+mesh.geometry.type+' '+bounds.min.toArray()+' to '+bounds.max.toArray())
        }
      }
    }
    console.log('S'+slot+' first split '+run.splits[0].toFixed(2)+'s, arrival '+run.arrival.toFixed(2)+'s')
    if(Math.abs(slots[slot])>run.arrival*catcherSpeed) throw Error('Cannot reach slot '+slot)
    if(visible<=run.arrival) throw Error('Early reveal: '+slot+' '+visible)
  }
  return count
}
