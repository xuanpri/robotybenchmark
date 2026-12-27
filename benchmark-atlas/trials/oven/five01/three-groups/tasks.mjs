import assert from 'node:assert/strict'
export {at} from '../tasks.mjs'
let state=24122008
function uniform(lo,hi){
 state=(Math.imul(1664525,state)+1013904223)>>>0
 return lo+(hi-lo)*state/2**32
}
export function generate(){
 const jobs=[]
 for(let round=1;round<=8;round++){
  const order=[0,1,2,3,4]
  for(let i=4;i>0;i--){let j=Math.floor(uniform(0,i+1));[order[i],order[j]]=[order[j],order[i]]}
  for(let chain=1;chain<=5;chain++){
   const trays=Array.from({length:5},()=>{
    const initial=uniform(.02,.16),rate=uniform(.034,.066),swing=rate*uniform(-.92,.92)
    const marks=[initial,initial+rate+swing,initial+rate*2+swing,initial+3*rate]
    const power=.4*(rate+Math.abs(swing))
    return {initial,rate,swing,marks,power,gold:3+(.49-marks[3])/power}
   })
   const gold=Math.min(...trays.map(a=>a.gold)),i=trays.findIndex(a=>a.gold===gold),k=order[chain-1]
   ;[trays[i],trays[k]]=[trays[k],trays[i]]
   assert(gold>3&&trays[k].gold===gold)
   jobs.push({round,chain,trays,gold,answer:k+1})
  }
 }
 return jobs
}
