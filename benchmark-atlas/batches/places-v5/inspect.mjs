import {bundle,laboratory} from '../../tools/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const js=await bundle('../batches/places-v5/optics.js','Audit')
const out=new URL((process.argv[2]||'evidence')+'/',import.meta.url);mkdirSync(out,{recursive:true})
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 const ids=process.argv.slice(3);for(const id of ids.length?ids:await page.evaluate(()=>Audit.ids)){
  const result=await page.evaluate(id=>Audit.check(id),id)
  writeFileSync(new URL(id+'.json',out),JSON.stringify(result))
  console.log(id,result.initial,result.onset,result.boundary)
 }
})
