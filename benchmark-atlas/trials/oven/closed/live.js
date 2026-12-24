import {episode} from '../../../embodied-v2/episode'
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
