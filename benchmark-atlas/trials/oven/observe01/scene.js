import {episode} from '../history01/episode'
import {sensors} from '../view'
export function capture(jobs){
 const e=episode('oven',2,0),cam=sensors(e),initial=e.sample(0)
 try{return jobs.map(({marks})=>{
 const power=marks.map(m=>Math.max(...m.slice(1).map((x,i)=>x-m[i]))*.4)
 const finish=marks.map((m,i)=>3+(.49-m[3])/power[i])
 const times=[0,1,2,3,Math.min(...finish),Math.max(...finish)]
 const pics=times.map(t=>{
 const [u,secondary]=marks.map((m,i)=>t<=3?m[t]:Math.min(1,m[3]+(t-3)*power[i]))
 cam.sync({...initial,tick:t,seconds:t,dynamics:{u,secondary}})
 const c=cam.render('full'),png=c.toDataURL('image/png').split(',')[1]
 return png
 })
 return {finish,pics}
 })}finally{cam.dispose()}
}
