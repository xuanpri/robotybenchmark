import {T,group,box,oval,bar,robot,lighting,bake,mat} from '../../assets/kit'
import {oven} from '../../assets/sets'
import {refineScene} from '../../panorama-review/revisions'
import {gpu,lens,v} from '../../src/gate-camera'


import {sample} from '../design'

function plate(parent,x,i){
 const pan=group(parent,x,.657,-.09)
 box(pan,'iron',0,.018,0,.898,.045,.98,.02)
 for(const side of [-1,1]){
  box(pan,'steel',side*.437,.054,0,.025,.065,.97,.01)
  box(pan,'steel',0,.052,side*.48,.888,.065,.025,.01)
 }
 box(pan,'teal',0,-.012,.507,.86,.126,.048,.012)
 for(const dx of [-.26,.26])bar(pan,'brass',[dx-.092,-.009,.54],[dx+.092,-.009,.54],.017)
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');g.fillStyle='#fff2d6';g.fillRect(0,0,128,128);g.fillStyle='#143e39';g.font='bold 111px sans-serif';g.textAlign='center';g.fillText(i,64,105)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 box(pan,new T.MeshBasicMaterial({map,toneMapped:false}),0,-.01,.537,.14,.14,.011)
}
function bread(scene,x){
 const node=group(scene,x,.6975,-.09),surface=mat('porcelain').clone(),ridge=mat('milk').clone()
 const body=oval(node,surface,0,.158,0,.39,.244,.417)
 body.geometry=new T.SphereGeometry(1,48,32)
 const pos=body.geometry.attributes.position
 for(let j=0;j<pos.count;j++){
  pos.setY(j,Math.max(-.158/.244,pos.getY(j)))
  for(const k of [0,2]){const u=pos.getComponent(j,k);pos.setComponent(j,k,Math.sign(u)*Math.pow(Math.abs(u),.86))}
 }
 body.geometry.computeVertexNormals()
 for(const z of [-.165,0,.165]){
  const cut=oval(node,ridge,0,.158+.244*Math.sqrt(1-(z/.417)**2)-.017,z,.215,.028,.04)
  cut.rotation.order='YXZ';cut.rotation.y=-.36;cut.rotation.x=z*1.25;cut.rotation.z=-z*.43
 }
 return {node,apply(u,rise,reverse){
  surface.color.setHSL(.095-.055*u,.49,.76-.55*u)
  ridge.color.copy(surface.color).lerp(new T.Color('#fff0ca'),.46)
  const h=Math.min(1,Math.pow(u/.65,rise))
  node.scale.y=.52+.885*(reverse?1-h:h)
 }}
}
function build(n){
 const scene=new T.Scene();lighting(scene)
 const fixed=group(scene),unused=group(new T.Group())
 box(fixed,'#c7d1c6',0,-.69,0,200,.2,200)
 oven(fixed,unused,2);refineScene({id:'oven'},fixed,unused)
 const shell=fixed.children.find(x=>x.isGroup&&x.position.x===-.75&&x.position.z===-.32)
 if(!shell)throw Error('Missing oven assembly')
 shell.scale.x=n===2?1:1.47
 // Keep knobs, burners, door rails and upright steel sections at their original gauge.
 for(const o of shell.children)if(Math.abs(o.position.x)>.1&&o.isMesh)o.scale.x/=shell.scale.x
 const kettle=fixed.children.find(o=>o.isGroup&&o.position.x===-1.32&&o.position.y===1.92)
 kettle.position.x=-.75-.55*shell.scale.x
 for(const o of shell.children)if(o.isMesh&&o.position.y===.62)o.scale.x*=1.025
 
 const pans=Array.from({length:n},(_,i)=>{
  const x=-.75+(i-(n-1)/2)*.94
  plate(fixed,x,i+1)
  return bread(scene,x)
 })
 const x=-2.32,z=2.22
 const body=robot(scene,x,z)
 const eyes=[v(-.75,.95,-.09),v(2.5,1,2.65)].map(dest=>{
 const c=lens(v(x,1.07,z),dest,51);c.aspect=1.6;c.updateProjectionMatrix();return {c,yaw:Math.atan2(dest.x-x,dest.z-z)}})
 bake(fixed)
 const cam=lens(v(-2.05,2.34,5.62),v(-.88,1.00,-.12),40)
 cam.aspect=1.6;cam.updateProjectionMatrix()
 return {scene,cam,pans,eyes,body}
}
export function studio(){
 const renderer=gpu(1024,640),cache=new Map()
 function draw(job,t,reverse,zoom,w=1024,hide=-1,limited=false){
  if(!cache.has(job.n))cache.set(job.n,build(job.n))
  const {scene,cam,pans,eyes,body}=cache.get(job.n)
  pans.forEach((b,i)=>{const p=job.pans[i];b.apply(sample(p,t),p.rise,reverse);b.node.visible=hide!==-2&&i!==hide})
  const h=w*5/8
  if(renderer.domElement.width!==w)renderer.setSize(w,h,false)
  if(zoom){
   const f=2
   cam.setViewOffset(w*f,h*f,w*(.511*f-.5),h*(.545*f-.5),w,h)
  }else cam.clearViewOffset()
  const eye=eyes[+(t>3)];body.visible=!limited;body.rotation.y=eye.yaw;renderer.render(scene,limited?eye.c:cam)
  return renderer.domElement
 }
 return draw
}

export {trial} from '../design'
