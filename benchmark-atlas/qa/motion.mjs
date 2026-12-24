import {bundle,laboratory} from '../tools/browser.mjs'
import {items,config,read,version,dir} from './config.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../qa/motion.js','Motion')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const {id} of items){
  const {worlds,version:v}=read('worlds/'+id+'.json')
  if(v!==version)throw Error('pipeline mismatch')
  const r=await page.evaluate(([id,ws,hz])=>Motion.audit(id,ws,hz),[id,worlds,config.hz])
  writeFileSync(new URL('motion/'+id+'.json',dir),JSON.stringify({...r,version}))
  console.log(id,r.edges,r.samples,r.invalid)
 }
})
