import {bundle,laboratory} from '../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const js=await bundle('../style-review/lift-clearance.js','Study')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const grade of ['L1','L2']){
  const id='45-'+grade,data=await page.evaluate(id=>Study.inspect(id),id)
  writeFileSync(new URL('45/'+id+'-cargo-clearance.json',import.meta.url),JSON.stringify(data,null,2))
  console.log(id,data.closest,data.intersections.length)
  assert.equal(data.intersections.length,0)
 }
})
