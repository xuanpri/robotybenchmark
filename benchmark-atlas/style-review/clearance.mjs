import {bundle,laboratory} from '../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../style-review/clearance.js','Study')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const site of process.argv.slice(2))for(const grade of ['L1','L2']){
  const id=site+'-'+grade,r=await page.evaluate(id=>Study.clearance(id),id)
  writeFileSync(new URL(site+'/'+id+'-clearance.json',import.meta.url),JSON.stringify(r,null,2))
  console.log(id,r.min,r.cartMin)
 }
})
