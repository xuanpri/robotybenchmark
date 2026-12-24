import {kitchen,imageOf} from './scene'
import {oracle,replay} from '../sets-v4/kitchen-kernel'
function difference(a,b,threshold){
 let count=0
 for(let j=0;j<a.data.length;j+=4){
  if(Math.max(Math.abs(a.data[j]-b.data[j]),Math.abs(a.data[j+1]-b.data[j+1]),Math.abs(a.data[j+2]-b.data[j+2]))>threshold)count++
 }
 return count
}
export function sample(level){
 const e=oracle(level,0),rig=kitchen(level),first=e.records.find(r=>['left','right'].includes(r.id))
 const prefix=replay(level,0,e.records.filter(r=>r.end<=first.start).map(r=>r.id))
 function count(s){
  rig.sync(s)
  return Object.fromEntries(['full','limited'].map(eye=>{
   const normal=imageOf(rig,eye);return [eye,[0,1].map(i=>difference(normal,imageOf(rig,eye,[i]),eye==='limited'?0:10))]
  }))
 }
 const rows=[]
 for(let tick=0;tick<=first.start*4;tick++)rows.push({t:tick/4,...count(e.sample(tick/4))})
 const boundary=count(prefix.sample())
 const later=e.records.filter(r=>r.start>first.start&&['left','right','plate'].includes(r.id)).map(r=>({
  action:r.id,t:r.start-.25,...count(e.sample(r.start-.25))
 }))
 const feet=[]
 for(let seed=0;seed<8;seed++){
  const run=oracle(level,seed);let maxGap=0
  for(let n=0;n<=run.clock()*4;n++){
   const s=run.sample(n/4);rig.sync(s);const gaps=rig.wheelContact(s)
   if(gaps.some(v=>v===null))throw Error('missing wheel support')
   maxGap=Math.max(maxGap,...gaps.map(Math.abs))
  }
  feet.push({seed,outcome:run.outcome(),maxGap})
 }
 rig.dispose();return {level,seed:0,first,rows,boundary,later,feet}
}
