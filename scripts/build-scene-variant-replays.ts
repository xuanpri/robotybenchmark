import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {Physics,DT} from '../src/sim/world'
import {scene2,scene3,scene4} from '../src/study/scene-variants'
import type {Replay,AttemptFilm,Sample} from '../src/video/replay'

const root=resolve('results/scene-variants'),variants=[['scene-2',scene2()],['scene-3',scene3()],['scene-4',scene4()]] as const
for(const [name,cfg] of variants){
  const dir=join(root,name);mkdirSync(dir,{recursive:true});const physics=new Physics(cfg,1)
  const duration=18,frames:Sample[]=[]
  for(let tenth=0;tenth<=duration*10;tenth++){
    const time=tenth/10,robots=physics.robots(Math.round(time/DT)).map(r=>({id:r.id,position:[...r.position] as [number,number],heading:r.heading}))
    const frame={time,player:[...cfg.room.spawn] as [number,number],heading:0,outcome:'active' as const,robots}
    frames.push({full:frame,limited:frame})
  }
  const film:AttemptFilm={id:name+'-motion',stage:name.toUpperCase()+' / N'+cfg.robotCount,attempt:1,seed:1,config:cfg,hp:100,after:100,result:'active',frames,decisions:[{action:'PATROL MOTION',start:0,end:duration,latency:0,reason:'Deterministic patrol preview'}]}
  const replay:Replay={version:1,agent:'Scene survey',demo:true,maxHP:100,attempts:[film]}
  writeFileSync(join(dir,'config.json'),JSON.stringify(cfg,null,2)+'\n')
  writeFileSync(join(dir,'replay.json'),JSON.stringify(replay))
  console.log(name,cfg.robotCount,cfg.visionRange,cfg.visionDegrees)
}
