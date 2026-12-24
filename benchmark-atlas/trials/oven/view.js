import {episode} from '../../embodied-v2/episode'
import {sensors as camera} from '../../panorama-review/sensors'
import {views} from '../../panorama-review/scene'
import {decorate,enabled,galleryView} from '../../style-review/range'
export function sensors(e){
 const id='01-L'+e.level,[eye,at,fov]=galleryView(id,views.oven)
 return camera(e,512,320,{eye,at,fov},enabled(id)?p=>decorate(p,id):null)
}
export function scan(level,seed,k,images){
 const start=()=>{const e=episode('oven',level,seed);for(const a of ['wait','prepare','route'+k])e.step(a);return e}
 const e=start(),s=sensors(e),rows=[],frames={},ends=[]
 function check(a,t,tag,save=false){
  const snap=a.sample(t);s.sync(snap)
  const row={tag,t}
  for(const eye of ['full','limited']){
   const c=s.render(eye)
   if(save&&images)frames[[k,t,eye].join('-')]=c.toDataURL().split(',')[1]
   row[eye]=s.evidence(eye,c,null,eye==='full'?10:0)
   if(eye==='full'&&s.targetCount>1)row.targets=Array.from({length:s.targetCount},(_,i)=>s.evidence(eye,null,i,10))
  }
  rows.push(row)
 }
 try{
 for(let t=0;t<4;t+=.25)check(e,t,'prefix',[0,1,3].includes(t))
 while(e.outcome()==='running'){
  const t=e.clock()
  check(e,t,'prefix',true)
  if(e.legal().includes('execute'+k)){
   const b=start();while(b.clock()<t)b.step('wait')
   b.step('execute'+k);ends.push([t,b.clock(),b.outcome()])
   for(let u=t+.25;u<=b.clock();u+=.25)check(b,u,'execute@'+t)
  }
  e.step('wait')
  for(let u=t+.25;u<e.clock();u+=.25)check(e,u,'prefix')
 }
 check(e,e.clock(),'timeout')
 return {rows,frames,ends}
 }finally{s.dispose()}
}
