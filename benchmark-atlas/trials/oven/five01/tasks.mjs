let state=24120905
const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32)
function shuffle(a){for(let j=a.length-1;j>0;j--){const i=Math.floor(rand()*(j+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function generate(){
 const jobs=[]
 for(let round=1;round<=8;round++){
  const chains=shuffle([1,2,3,4,5])
  const base=.028+rand()*.043,rate=.045+.012*rand()
  const trays=shuffle([0,.18,.37,.59,.91].map(strength=>{
   const s=rate*strength*(rand()<.5?-1:1)
   const marks=[base,base+rate+s,base+2*rate+s,base+3*rate]
   const power=.4*(rate+Math.abs(s))
   return {marks,power,gold:3+(.49-marks[3])/power}
  }))
  for(const chain of chains){
   const times=trays.map(t=>t.gold),gold=Math.min(...times)
   jobs.push({round,chain,trays:[...trays],gold,answer:1+times.indexOf(gold)})
   trays.push(trays.shift())
  }
 }
 return jobs
}
export function at(job,t){
 return job.trays.map(({marks:m,power})=>{
  if(t>=3)return Math.min(1,m[3]+power*(t-3))
  const i=Math.floor(t);return m[i]+(m[i+1]-m[i])*(t-i)
 })
}
