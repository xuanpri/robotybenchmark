import {episode} from '../../embodied-v2/episode'
import {sensors} from './view'
export function examples(l,seed,k,t){
 const e=episode('oven',l,seed),s=sensors(e)
 try{
 for(const a of ['wait','prepare','route'+k])e.step(a)
 while(e.clock()<t)e.step('wait')
 e.step('execute'+k)
 return s.pair(e.sample(e.clock())).map(c=>c.toDataURL().split(',')[1])
 }finally{s.dispose()}
}
