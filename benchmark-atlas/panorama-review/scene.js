import {catalog} from '../src/tasks'
import {episode,oracle} from '../embodied-v2/episode'
import {hz} from '../embodied-v2/playback'
import {sensors} from './sensors'
export {catalog,hz}
export const views={
 oven:[[-3.8,2.9,5.2],[-.65,.92,.45],47],
 conveyor:[[.2,9,1.7],[0,1,.3],49],
 train:[[-4.5,8,3.4],[0,.7,-.6],65],
 dock:[[5,4.5,6],[.3,.9,.3],52],
 rotary:[[3,5,6],[.5,1,.3],53],
 green:[[1.1,2.9,6.7],[.8,1.3,1.4],58],
 wheel:[[3.1,5.4,8.8],[.3,2.95,-.15],52],
 clean:[[.5,7,6],[.1,.4,.3],53],
 fire:[[.8,7.4,5.6],[0,.38,0],55],
 ball:[[2,8.5,3.4],[.65,1,.45],55]
}
export function openLevel(id,level){
 const [eye,at,fov]=views[id]
 const e=episode(id,level,0)
 if(!oracle(e))throw Error('Replay failed: '+id+' L'+level)
 const s=sensors(e,512,320,{eye,at,fov})
 const actionStart=prefix=>e.segments.find(x=>x.action.startsWith(prefix)).start
 const phases={initial:0,observation:0,transition:actionStart('prepare'),hidden:actionStart('route'),decision:actionStart('route'),commit:actionStart('execute'),terminal:e.clock()}
 return {e,s,phases:()=>phases,end:()=>Math.round(e.clock()*hz),pair:frame=>s.pair(e.sample(frame/hz))}
}
