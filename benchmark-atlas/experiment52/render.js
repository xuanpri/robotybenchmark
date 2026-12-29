import {build} from './scene'
import {gpu} from '../src/gate-camera'
let r,rig
export function init(s,n){
 r??=gpu(640,400)
 if(rig)rig.scene.traverse(o=>{if(o.geometry)o.geometry.dispose()})
 rig=build(s,n)
 r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
 rig.targets.forEach(o=>o.traverse(k=>k.castShadow=false))
}
export function frames(w,check){
 const {scene,cam,limited,targets,update}=rig,c=r.domElement
 const cv=document.createElement('canvas');cv.width=c.width;cv.height=c.height
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 function read(){ctx.drawImage(c,0,0);return ctx.getImageData(0,0,c.width,c.height).data}
 function diff(a,b){let n=0;for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>10)n++;return n}
 const result=[]
 let prev
 for(let j=0;j<5;j++){
  update(w,j);r.render(scene,cam)
  const pixels=read(),row={full:c.toDataURL('image/png').split(',')[1],motion:prev?diff(pixels,prev):null}
  prev=pixels
  if(check){
   row.mask=targets.map(o=>{o.visible=false;r.render(scene,cam);const count=diff(pixels,read());update(w,j);o.visible=true;update(w,j);return count})
   r.render(scene,limited);if(w.index===0)row.limited=c.toDataURL('image/webp',.94).split(',')[1]
   const early=read();targets.forEach(o=>o.visible=false);r.render(scene,limited);row.first=diff(early,read());targets.forEach(o=>o.visible=true);update(w,j)
  }
  result.push(row)
 }
 return result
}
