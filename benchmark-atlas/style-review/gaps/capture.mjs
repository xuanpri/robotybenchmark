import {laboratory,bundle} from '../../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../style-review/logic/probe.js','Review')
const [site]=process.argv.slice(2),tasks=[...Array.from({length:8},(_,i)=>['L2',i]),['L1',0]]
await Promise.all(Array.from({length:3},()=>laboratory(async page=>{
 await page.addScriptTag({content:js})
 while(tasks.length){
  const [l,seed]=tasks.shift(),id=site+'-'+l
  const r=await page.evaluate(([id,seed])=>Review.probe(id,seed),[id,seed])
  const out='style-review/gaps/'+id+'-'+seed
  writeFileSync(out+'.webp',Buffer.from(r.image,'base64'));delete r.image
  writeFileSync(out+'.json',JSON.stringify(r))
  console.log(id,seed,r.status,r.boundary,Math.min(...r.rows.flatMap(x=>x.full)),r.rows[4].limitedSignal)
 }
})))
