// Intermediate physical audit only. Do not deliver these samples to either policy.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {laboratory} from '../../../tools/browser.mjs'
import {code} from './render.mjs'
const out='phaseE2/r1/',results=[]
await laboratory(async page=>{
 await page.addScriptTag({content:code})
 await page.evaluate(()=>Trial.init('48'))
 for(const pool of ['base','cross']){
  const worlds=JSON.parse(fs.readFileSync(out+pool+'/48/worlds.json','utf8'))
  const rows=await page.evaluate((ws)=>{
   const times=[0,.40,.5,.75,.875,1,2,3]
   const q=times.map(t=>{
    // A braking profile over the last half-second, continuous at first reversal.
    const copy=structuredClone(ws)
    for(const [g,v] of Object.entries(copy))for(const w of v){
     const interval=Math.min(2,Math.floor(t)),f=t-interval
     const progress=f*f*(3-2*f)
     const a=w.frames[interval],b=w.frames[interval+1]
     w.frames[0]=a.map((x,i)=>x+(b[i]-x)*progress)
    }
    return Trial.examine(copy,0,true).map(r=>[r.id,r.objects.at(-1).root[0].slice(2,5)])
   })
   return q[0].map(([id],k)=>({id,times,pos:q.map(r=>r[k][1])}))
  },worlds)
  for(const r of rows.filter(x=>x.id.includes('P1'))){
   let x=r.pos.map(v=>v[0])
   let velocities=x.slice(1).map((v,i)=>(v-x[i])/(r.times[i+1]-r.times[i]))
   const [initial,a,b,c,d,e,f]=velocities
   assert(initial>0&&a>b&&b>c&&c>d&&d>0&&e<0&&f>0)
   results.push({pool,...r,velocities})
  }
 }
})
assert.equal(results.length,28)
fs.writeFileSync(out+'braking.json',JSON.stringify(results))
console.log('28/28')
