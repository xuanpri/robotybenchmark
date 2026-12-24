import {episode} from './episode'
import {sensors} from '../view'
export {enumerate} from './tree'
const pixels=c=>c.getContext('2d').getImageData(0,0,512,320).data
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
function changed(a,b){let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])))>10)n++;return n}
export async function scan(level,seed,k,pair){
 const e=episode('oven',level,seed),s=sensors(e),rows=[]
 let initial,held,previous
 try{
 while(e.outcome()==='running'){
  const t=e.clock(),[a,b]=s.pair(e.sample(t)),full=pixels(a),lim=pixels(b)
  const row={t,f:await digest(full),l:await digest(lim),full:s.evidence('full',a,null,10),limited:s.evidence('limited',b),target:[]}
  for(let i=0;i<level;i++)row.target.push(level===1?row.full:s.evidence('full',null,i,10))
  if(t<=3){
   if(previous)row.change=changed(lim,previous)
   previous=lim
   if(pair[0]===seed){initial??=[];initial.push(lim)}
   if(pair[1]===seed)row.difference=changed(lim,window.hist[t])
  }
  if(t===6)held=full
  if(t===9)row.evolution=changed(full,held)
  rows.push(row)
  if(t!==e.clock())throw Error('clock')
  if(!e.step(t===3?'prepare':t===5?'route'+k:'wait').accepted)throw Error('step')
 }
 if(initial)window.hist=initial
 return rows
 }finally{s.dispose()}
}
