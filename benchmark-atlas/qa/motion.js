import {open} from './adapter'
import {pose} from '../batches/sets-v4/interaction'
import {device} from '../batches/places-v6/scene'
import {rig} from '../batches/completion/scene'
const distance=(a,b)=>a&&b?Math.hypot(...a.map((v,i)=>v-b[i])):0
let dev
export function audit(id,worlds,hz){
 const result={edges:0,samples:0,invalid:0,events:{},counts:{}}
 for(const {seed,nodes} of worlds){
  const obj=open(id,seed)
  let sample,view
  if(obj.kind==='completion'){
   dev??=device()
   view=rig(obj.e,dev,fn=>{sample=fn})
  }
  try{
   const times=new Map()
   for(const {path,t,status} of nodes){
    times.set(path.join('/'),t)
    if(!path.length)continue
    const start=times.get(path.slice(0,-1).join('/'))
    const r=open(id,seed)
    for(const a of path)r.step(a)
    if(t!==r.clock()||r.status()!==status)throw Error('runner divergence '+id)
    if(sample)obj.e.history.splice(0,obj.e.history.length,...r.e.history)
    function at(time){
     if(sample){const a=sample(time);return [a.base,a.tip]}
     if(r.kind==='sets'){const a=pose(r.e,time);return [a.base,a.hand,...a.loads]}
     const a=r.e.sample(time)
     return r.old?[a.body.p]:[a.actor,a.hand,...a.pots.map(o=>[o.x,o.y,o.z])]
    }
    function record(key,value,time,threshold){
     if(!Number.isFinite(value)){result.invalid++;return}
     if(value>threshold)result.counts[key]=(result.counts[key]||0)+1
     if(value>(result.events[key]?.value??0))result.events[key]={seed,path,time,value,status}
    }
    let last=at(start)
    result.edges++
    for(let k=start*hz+1;k<=t*hz;k++){
     const time=k/hz,next=at(time)
     result.samples++
     record('speed',distance(last[0],next[0])*hz,time,4)
     record('reach',distance(next[0],next[1]),time,2)
     if(k===start*hz+1||k===t*hz){
      const a=k===start*hz+1?last:at(time-.0001)
      const b=k===start*hz+1?at(start+.0001):next
      for(let i=0;i<a.length;i++)record(['jump','tipJump'][i]||'loadJump',distance(a[i],b[i]),k===start*hz+1?start:t,.02)
     }
     last=next
    }
   }
  }finally{view?.dispose()}
 }
 return result
}
