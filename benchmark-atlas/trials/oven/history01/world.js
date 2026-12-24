import {world as base} from '../../../src/tasks'
// Two independent thermostats. During conditioning a high-output element
// cycles around the same mean as a steady one. Finish at 40% rated output.
export function world(id,level,seed){
 const {config,resolveEnd}=base(id,level,seed)
 const trays=[0,1].map(k=>{
  const boost=(seed&1)===k
  const phase=seed&(2<<k)?-1:1
  const start=level===1 && seed>=4?.055:.035
  const mean=.05, offset=.021
  const marks=[0,1,2,3].map(t=>start+mean*t+phase*offset*(boost&&(t===1||t===2)?-1:1))
  const peak=Math.max(...marks.slice(1).map((x,i)=>x-marks[i]))
  return t=>{
   if(t>=3)return Math.min(1,marks[3]+.4*peak*(t-3))
   const i=Math.floor(t)
   return marks[i]+(marks[i+1]-marks[i])*(t-i)
  }
 })
 function sample(t){return {u:trays[0](t),secondary:level===2?trays[1](t):trays[0](t)}}
 function wins(t,k){
  const {u,secondary}=sample(resolveEnd(t,k)),a=k?secondary:u,b=k?u:secondary
  return Math.abs(a-.49)<.04&&(level===1||a>=b)
 }
 return {config:{...config,cutoff:6},sample,wins,resolveEnd,fire:null}
}
