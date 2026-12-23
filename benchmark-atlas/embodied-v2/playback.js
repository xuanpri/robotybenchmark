import {catalog} from '../src/tasks'
import {episode,oracle} from './episode'
import {sensors,visualAgent} from './sensors'
export {catalog}
export const hz=4
export function session(id,level,seed=0,width=512,height=320,manual=false){
 const e=episode(id,level,seed),s=sensors(e,width,height)
 if(!manual&&!oracle(e)){s.dispose();throw Error('No successful staged Oracle for this seed')}
 const agent=visualAgent(e,s,'limited')
 function pair(frame){return s.pair(e.sample(frame/hz))}
 function phases(){
  const a=e.segments,prep=a.find(x=>x.action==='prepare'),route=a.find(x=>x.action.startsWith('route')),act=a.find(x=>x.action.startsWith('execute'))
  return {initial:0,observation:0,transition:prep?.start,hidden:prep?.end,decision:route?.start,commit:act?.start,terminal:e.outcome()==='running'?undefined:e.clock()}
 }
 return {e,s,agent,pair,phases,end:()=>Math.round(e.clock()*hz),label(id){
  return id==='wait'?'Wait / observe':id==='prepare'?e.r.prepare:id.startsWith('route')?e.r.select[Number(id.at(-1))]:e.r.finish
 }}
}
