import fs from 'node:fs'
import {laboratory} from '../../../tools/browser.mjs'
import {code} from './render.mjs'
const template={n:3,p:1,index:0,id:34,a:Array.from({length:3},()=>[10,.08,.5])}
await Promise.all([0,1,2,3].map(k=>laboratory(async page=>{
 await page.addScriptTag({content:code})
 await page.evaluate(()=>Trial.init('34'))
 for(let i=k*100;i<(k+1)*100;i+=10){
  const batch=Array.from({length:10},(_,z)=>({...template,index:i+z,frames:Array.from({length:5},()=>Array(3).fill(.1+(i+z)*.001))}))
  const rows=await page.evaluate(b=>Trial.capture(b,2,true),batch)
  for(const q of rows)for(const key of ['png','full'])fs.writeFileSync('phaseE2/r1/cal/'+key+q.i+'.png',Buffer.from(q[key],'base64'))
 }
})))
