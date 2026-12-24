import {bundle,laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const js=await bundle('../batches/sets-v3/sightlines.js','Sight'),base=new URL('./',import.meta.url)
await laboratory(async page=>{await page.addScriptTag({content:js})
 for(const row of JSON.parse(readFileSync(new URL('design.json',base)))){
 const id=row['设计 ID'],data=await page.evaluate(id=>Sight.trace(id),id);writeFileSync(new URL('evidence/'+id+'/sightlines.json',base),JSON.stringify(data))
 console.log(id,data.map(r=>r.rays.filter(h=>h.hit).length).join(' → '))
 }})
