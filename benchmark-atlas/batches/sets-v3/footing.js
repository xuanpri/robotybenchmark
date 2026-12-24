import {device,studio,frame} from './scene'
import {oracle,replay} from './runner'
export function survey(id){
 const dev=device(),rig=studio(id,dev),rows=[],bad=[]
 try{for(let seed=0;seed<8;seed++){
  const e=replay(id,seed,oracle(id,seed).plan)
  for(let n=0;n<=e.state().t*4;n++){const f=frame(e,n/4);rig.sync(f)
   const gaps=rig.wheelContact(f);rows.push({seed,t:n/4,gaps})
   if(gaps.some(v=>v===null||v>.055))bad.push(rows.at(-1))
  }
 }}finally{rig.dispose();dev.dispose();dev.forceContextLoss()}
 return {id,rows,bad}
}
