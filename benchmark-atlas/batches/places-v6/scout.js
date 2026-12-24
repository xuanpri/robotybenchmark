import {studio,frame,device} from './scene'
import {oracle,replay} from './runner'
const dev=device(),c=document.createElement('canvas')
c.width=512;c.height=320
const ctx=c.getContext('2d',{willReadFrequently:true})
function pixels(img){ctx.drawImage(img,0,0);return ctx.getImageData(0,0,512,320).data}
export function scout(id,eye){
 let cam
 const e=replay(id,0,oracle(id,0).plan),rig=studio(id,dev,c=>cam=c)
 const end=e.history.find(r=>!['wait','walk','observe'].includes(r.a)).before.t
 let score=Infinity
 try{
 cam.position.set(...eye);cam.lookAt(0,.62,-.95);cam.fov=46;cam.updateProjectionMatrix()
 const ticks=Array.from({length:end*4+1},(_,n)=>n/4)
 for(const h of e.history)if(h.before.t>end)ticks.push(h.before.t-.25)
 for(const t of ticks){
  rig.sync(frame(e,t));const base=pixels(rig.render('full'))
  for(const i of [0,1]){
   const mask=pixels(rig.render('full',[i]));let n=0
   for(let j=0;j<mask.length;j+=4)if(Math.max(Math.abs(mask[j]-base[j]),Math.abs(mask[j+1]-base[j+1]),Math.abs(mask[j+2]-base[j+2]))>10)n++
   score=Math.min(score,n);if(score<12)return score
  }
 }
 return score
 }finally{rig.dispose()}
}
