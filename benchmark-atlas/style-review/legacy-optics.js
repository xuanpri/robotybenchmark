import {views} from '../panorama-review/scene'
import {episode,oracle} from '../embodied-v2/episode'
import {sensors} from '../panorama-review/sensors'
import {decorate,galleryView} from './range'
export function check(id,legacy){
 const e=episode(legacy,Number(id.at(-1)),0);if(!oracle(e))throw Error(id)
 const [eye,at,fov]=galleryView(id,views[legacy]),s=sensors(e,512,320,{eye,at,fov},p=>decorate(p,id)),rows=[]
 let cover
 try{
  for(let k=0;k<=e.clock()*4;k++){
   s.sync(e.sample(k/4))
   const full=s.render('full');if(!k)cover=full.toDataURL('image/webp',.90).split(',')[1]
   rows.push({k,full:s.evidence('full',full,null,10),limited:s.evidence('limited',s.render('limited'))})
  }
  return {result:{id,plan:e.segments.map(r=>r.action),rows,success:true},cover}
 }finally{s.dispose()}
}
