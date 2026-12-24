import {studio as original} from '../sets-v4/scene'
import {dress,cartLoad,movingFittings} from './places'
export {frame,device} from '../sets-v4/scene'
export function studio(id,renderer){return original(id,renderer,{dress,cartLoad,movingFittings})}
