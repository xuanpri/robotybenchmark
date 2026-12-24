import {episode} from '../../embodied-v2/episode'
import {sensors} from './view'
export function get(l,seed,k){
 const e=episode('oven',l,seed),s=sensors(e),out={}
 function save(){for(const eye of ['full','limited']){s.sync(e.sample(e.clock()));out[[l,seed,k,e.clock(),eye].join('-')]=s.render(eye).toDataURL().split(',')[1]}}
 try{save();for(const a of ['wait','prepare','route'+k,'wait']){e.step(a);save()}return out}finally{s.dispose()}
}
