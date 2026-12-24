import {episode} from './episode'
import {sensors} from '../view'
let e,s,eye
export function start(l,seed,v){
 e=episode('oven',l,seed);s=sensors(e);eye=v
 return read()
}
export function read(){
 s.sync(e.sample(e.clock()))
 return {t:e.clock(),legal:e.outcome()==='running'?e.legal():[],status:e.outcome(),image:s.render(eye).toDataURL('image/png').split(',')[1]}
}
export function act(action){
 if(!e.legal().includes(action)||!e.step(action).accepted)throw Error(action)
 return read()
}
export function dispose(){s.dispose()}
export function calibration(){
 const a=episode('oven',1,0),cam=sensors(a),snap=a.sample(0)
 snap.dynamics={u:.49,secondary:.49};cam.sync(snap)
 const c=cam.render('limited'),ctx=c.getContext('2d'),normal=ctx.getImageData(0,0,512,320)
 cam.evidence('limited',c,0,10)
 const hidden=ctx.getImageData(0,0,512,320).data,pts=[]
 for(let i=0;i<hidden.length;i+=4){
  const rgb=Array.from(normal.data.slice(i,i+3))
  if(rgb.some((v,j)=>Math.abs(v-hidden[i+j])>15))pts.push([i/4%512,Math.floor(i/2048),...rgb])
 }
 const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),left=Math.min(...x),top=Math.min(...y),w=Math.max(...x)-left+1,h=Math.max(...y)-top+1
 const rgb=[2,3,4].map(j=>pts.map(p=>p[j]).sort((a,b)=>a-b)[pts.length>>1])
 ctx.putImageData(normal,0,0)
 const card=document.createElement('canvas');card.width=360;card.height=144
 const g=card.getContext('2d');g.fillStyle='rgb('+rgb+')';g.fillRect(0,0,360,144)
 g.drawImage(c,left-5,top-5,w+10,h+10,0,0,Math.round(144*(w+10)/(h+10)),144)
 cam.dispose()
 return {rgb,left,top,w,h,count:pts.length,png:card.toDataURL().split(',')[1]}
}
export function verify(){
 const out=[]
 for(const l of [1,2])for(let seed=0;seed<8;seed++){
  const wins=[]
  for(let k=0;k<l;k++)for(let t=6;t<=29;t++){
   const a=episode('oven',l,seed)
   for(const cmd of ['wait','wait','wait','prepare','route'+k,...Array(t-6).fill('wait'),'execute'+k]){
    if(!a.legal().includes(cmd)||!a.step(cmd).accepted)throw Error(cmd)
   }
   if(a.outcome()==='success')wins.push(k+'@'+t)
  }
  if(!wins.length)throw Error('unsolvable')
  out.push({l,seed,wins})
 }
 return out
}
