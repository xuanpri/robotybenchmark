import {bundle,laboratory} from '../tools/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const site=process.argv[2],dir=new URL(site+'/',import.meta.url)
mkdirSync(dir,{recursive:true})
const js=await bundle('../style-review/inspect.js','SceneReview')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const level of ['L1','L2']){
  const id=site+'-'+level,{result:r,cover}=await page.evaluate(id=>SceneReview.inspect(id),id)
  writeFileSync(new URL(id+'.json',dir),JSON.stringify(r))
  assert(r.success&&r.onset!==null&&r.boundary===0&&r.change>=16&&r.rows.every(x=>x.full>=32&&Math.min(...x.fullEach)>=12),id+' visibility')
  writeFileSync(new URL(id+'.webp',dir),Buffer.from(cover,'base64'))
  console.log(id,r.onset,r.tick,r.boundary)
 }
})
