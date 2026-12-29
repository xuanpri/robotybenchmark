import {laboratory} from '../../../tools/browser.mjs'
import {code} from './render.mjs'
import fs from 'node:fs'
const d='phaseE3/oven/cal/'
fs.mkdirSync(d,{recursive:true})
const jobs=[2,3].flatMap(n=>Array.from({length:8},(_,i)=>[n,i]))
await Promise.all(Array.from({length:8},()=>laboratory(async page=>{
 await page.addScriptTag({content:code});await page.evaluate(()=>Trial.init('01'))
 while(jobs.length){
  const [n,i]=jobs.shift()
  for(const {e,bytes,...m} of await page.evaluate(([n,i])=>Trial.calibrate(n,i*100,i*100+100),[n,i])){
   fs.writeFileSync(d+e+n+'-'+i+'.bin',Buffer.from(bytes,'base64'))
   fs.writeFileSync(d+e+n+'-'+i+'.json',JSON.stringify(m))
  }
  console.log(n,i)
 }
})))
