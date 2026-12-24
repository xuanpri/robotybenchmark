import {bundle,laboratory} from '../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const [site,legacy]=process.argv.slice(2),js=await bundle('../style-review/legacy-optics.js','Audit')
await laboratory(async page=>{await page.addScriptTag({content:js})
 for(const g of ['L1','L2']){
  const id=site+'-'+g,{result,cover}=await page.evaluate(([id,legacy])=>Audit.check(id,legacy),[id,legacy])
  writeFileSync(new URL(site+'/'+id+'.json',import.meta.url),JSON.stringify(result))
  writeFileSync(new URL(site+'/'+id+'.webp',import.meta.url),Buffer.from(cover,'base64'))
 }
})
