import {bundle} from '../bundle.mjs'
import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const ids=process.argv.slice(2),read=x=>JSON.parse(fs.readFileSync(x))
await laboratory(async p=>{
 for(const id of ids){
 const js=await bundle(true,'tune'),groups=read('worlds/'+id+'.json')
 await p.goto('about:blank');await p.addScriptTag({content:js})
 const rows=await p.evaluate(({id,groups})=>{
   Trial.init(id)
   const jobs=Object.entries(groups).filter(([g])=>g[1]==3).flatMap(([g,a])=>a.map(w=>({...w,g})))
   return [0,2,4].flatMap(j=>Trial.probes(jobs,j).map(r=>r.spans.map((sp,k)=>{
     let a=0,l=512,h=0,t=320,b=0
     for(let i=0;i<sp.length;i+=2){
      let x=sp[i]%512,y=sp[i]>>9
      a+=sp[i+1];l=Math.min(l,x);h=Math.max(h,x+sp[i+1]);t=Math.min(t,y);b=Math.max(b,y+1)
     }
     return [Math.round(a/(r.sizes[k]||1)*1000),a,Math.min(h-l,b-t),Math.min(l,t,512-h,320-b)]
   })))
  },{id,groups})
 console.log(id,rows[0].map((_,k)=>rows[0][k].map((_,j)=>Math.min(...rows.map(r=>r[k][j]))).join('/')).join(' '))
 }
})
