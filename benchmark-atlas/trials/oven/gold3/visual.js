import {episode} from './episode'
import {sensors} from '../view'
export function check(l,seed){
 const e=episode('oven',l,seed),s=sensors(e),rows=[]
 try{
  for(const a of [null,'wait','wait','wait','prepare','route'+(l-1)]){
   if(a&&!e.step(a).accepted)throw Error(a)
   s.sync(e.sample(e.clock()))
   const row={t:e.clock()}
   for(const view of ['full','limited']){
    row[view]=Array.from({length:l},(_,i)=>s.evidence(view,null,i,10))
    for(const n of row[view])if(view==='limited'&&e.clock()>3?n!==0:n<12)throw Error(JSON.stringify(row))
   }
   rows.push(row)
  }
  return rows
 }finally{s.dispose()}
}
