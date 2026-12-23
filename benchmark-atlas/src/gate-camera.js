import * as T from 'three'
import {createFacility} from '../../temporal-gate/src/rendering/facility'
import {gateZ} from '../../temporal-gate/src/rendering/layout'
export const v=(...p)=>new T.Vector3(...p)
export function lens(eye, target, fov=48) {
  const cam=new T.PerspectiveCamera(fov,16/9,.035,115)
  cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();return cam
}
export function gpu(width,height){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(width,height,false);renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  return renderer
}
export function rays(cam,points,solids) {
  const ray=new T.Raycaster()
  return points.map(end=>{
    const ndc=end.clone().project(cam),delta=end.clone().sub(cam.position)
    ray.set(cam.position,delta.clone().normalize());ray.far=delta.length()-.02
    const hits=ray.intersectObjects(solids,false)
    return {inside:[ndc.x,ndc.y,ndc.z].every(n=>Math.abs(n)<=1),block:hits[0]?.object.name|| (hits.length?'solid':null)}
  })
}
export function gateLab(renderer) {
  const scene=new T.Scene(), bay=createFacility(scene)
  scene.background=new T.Color(0x293c44)
  bay.section(false,false,false);bay.opticalScreen.visible=false
  bay.solidOccluders.forEach((m,i)=>{m.name='duct-'+i})
  const legacy=lens(v(0,6.22,10),v(0,2.6,gateZ),51)
  const camera=lens(v(0,2.1,-20),v(0,2.3,gateZ),46)
  const full=lens(v(-2.4,2.6,-19.8),v(0,2.3,gateZ),46)
  // Physical, lens-mounted inspection shutter with a fixed ribbed interior.
  const shutter=new T.Group()
  shutter.quaternion.copy(camera.quaternion)
  const closed=camera.localToWorld(v(0,0,-.65))
  const panel=new T.Mesh(new T.BoxGeometry(1.3,.78,.055),new T.MeshStandardMaterial({color:0x405659,roughness:.89}))
  panel.name='inspection shutter';shutter.add(panel)
  for(let i=-4;i<=4;i++){
    const rib=new T.Mesh(new T.BoxGeometry(1.3,.016,.019),new T.MeshStandardMaterial({color:0x597071}))
    rib.position.set(0,i*.08,.033);shutter.add(rib)
  }
  scene.add(shutter)
  const probes=[-1.45,0,1.45].flatMap(x=>[.35,1.15,2.05,2.9].map(y=>v(x,y,gateZ+.14)))
  function set(ratio,opaque,progress=.65){
    bay.effects(null,0,progress,false);bay.displayGate(ratio);bay.physicalGlass(!opaque)
    shutter.position.copy(closed).addScaledVector(v(1,0,0),opaque?0:2)
    scene.updateMatrixWorld(true)
  }
  function diagnose(cam,objects){return rays(cam,probes,objects)}
  function draw(mode){renderer.render(scene,{before:legacy,full,limited:camera}[mode])}
  return {set,draw,diagnostics(){
    set(.5,false)
    const before=diagnose(legacy,bay.solidOccluders),clear=diagnose(camera,[...bay.solidOccluders,panel])
    set(.5,true)
    return {before,clear,full:diagnose(full,[...bay.solidOccluders,panel]),blocked:diagnose(camera,[...bay.solidOccluders,panel])}
  }}
}
