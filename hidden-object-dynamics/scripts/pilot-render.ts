import {variants} from '../src/layout'
import { createBoard } from '../src/scene'
import { experiment, pilotSettings, predictionInput, type Condition } from '../src/experiment'

const canvas = document.createElement('canvas')
let board: ReturnType<typeof createBoard>
const cache = new Map<string,string>()
export function capture(seed:number, view:Condition,version:number) {
  board ??= createBoard(canvas,504,version>1,variants[version-3])
  return predictionInput(seed,view,(frame,camera)=>{
    const key = JSON.stringify([camera,frame])
    let url = cache.get(key)
    if(!url){
      board.render(frame,camera)
      url=canvas.toDataURL('image/jpeg',.9)
      cache.set(key,url)
    }
    return url
  },pilotSettings(version).intervalSeconds*experiment.tickRate,version)
}
