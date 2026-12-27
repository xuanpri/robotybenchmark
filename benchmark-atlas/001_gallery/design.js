import {world} from '../trials/oven/history01/world'
const peak=a=>Math.max(...a.slice(1).map((v,i)=>v-a[i]))
function tray(marks,rise=1){
 const power=.4*peak(marks)
 return {marks,power,rise,gold:3+(.49-marks[3])/power}
}
function random(seed){
 let x=seed
 return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
}
export function trial(n,d,index){
 const seed=[0,1,2,3,4,5,6,7,0][index]
 let pans
 if(d===0){
  const w=world('oven',2,seed)
  pans=['u','secondary'].map(k=>tray([0,1,2,3].map(t=>w.sample(t)[k])))
  if(n===3){
   const extra=tray([0,1,2,3].map(i=>.043+.05*i))
   pans.splice(1,0,extra)
   const fast=pans.findIndex(p=>p.power>.03),to=(index*2+1)%3
   ;[pans[fast],pans[to]]=[pans[to],pans[fast]]
  }
 }else{
  const rng=random(2873101+index*3959)
  pans=Array.from({length:n},()=>{
   const b=.02+rng()*.14,r=.034+rng()*.032,a=r*(rng()*1.84-.92)
   return tray([b,b+r+a,b+2*r+a,b+3*r],.8+.4*rng())
  })
  const i=pans.findIndex(p=>p.gold===Math.min(...pans.map(v=>v.gold)))
  const j=(n===2?[1,0,1,0,1,0,1,0,0]:[2,0,1,0,1,2,1,2,0])[index]
  ;[pans[i],pans[j]]=[pans[j],pans[i]]
 }
 const gold=Math.min(...pans.map(p=>p.gold))
 return {n,d,index,seed,pans,gold,winner:1+pans.findIndex(p=>p.gold===gold),end:Math.ceil(gold)+4}
}
export function sample(p,t){
 const i=Math.floor(t)
 return t>=3?Math.min(1,p.marks[3]+(t-3)*p.power):p.marks[i]+(p.marks[i+1]-p.marks[i])*(t-i)
}
