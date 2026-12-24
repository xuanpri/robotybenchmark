import {bundle,laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=await bundle('../batches/sets-v3/footing.js','Ground'),base=new URL('./',import.meta.url)
await laboratory(async page=>{
 for(const l of JSON.parse(readFileSync(new URL('design.json',base)))){
  const id=l['设计 ID'];await page.goto('https://atlas.test/');await page.addScriptTag({content:src})
  const r=await page.evaluate(id=>Ground.survey(id),id);writeFileSync(new URL('evidence/'+id+'/footing.json',base),JSON.stringify(r));console.log(id,r.rows.length,r.bad.length,JSON.stringify(r.bad.slice(0,1)))
 }
})
