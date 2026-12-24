import {bundle,laboratory} from '../../tools/browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const output=process.env.ATLAS_REVIEW_OUTPUT
const destination=output?pathToFileURL(output+'/'):import.meta.url
const js=await bundle('../batches/completion/optics.js','Study'),here=n=>new URL(n,destination)
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const site of process.argv.slice(2))for(const level of ['L1','L2']){
  const id=site+'-'+level,{data,pictures,thumb}=await page.evaluate(id=>Study.inspect(id),id)
  const dir=here('frames/'+id+'/')
  mkdirSync(dir,{recursive:true})
  for(const [k,img] of Object.entries(pictures))writeFileSync(new URL(k+'.webp',dir),Buffer.from(img,'base64'))
  writeFileSync(new URL('thumb.webp',dir),Buffer.from(thumb,'base64'))
  mkdirSync(here('checks/'),{recursive:true})
  writeFileSync(here('checks/'+id+'.json'),JSON.stringify(data))
  console.log(id,data.pass,data.change,data.rows[0].limited,data.onset,Math.min(...data.rows.flatMap(r=>r.fullEach)))
 }
})
