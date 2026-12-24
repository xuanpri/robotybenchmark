import {bundle,laboratory} from '../../tools/browser.mjs'
import {writeFileSync,mkdirSync,existsSync,copyFileSync,cpSync} from 'node:fs'
const js=await bundle('../batches/completion/optics.js','Study'),here=n=>new URL(n,import.meta.url)
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const site of process.argv.slice(2))for(const level of ['L1','L2']){
  const id=site+'-'+level,{data,pictures,thumb}=await page.evaluate(id=>Study.inspect(id),id)
  const dir=here('frames/'+id+'/')
  if(process.cwd().endsWith('/style-review')){
   const archive=here('../../style-review/'+site+'/before/development/'+id+'/')
   if(!existsSync(archive)){
    mkdirSync(archive,{recursive:true})
    if(existsSync(dir))cpSync(dir,new URL('frames/',archive),{recursive:true})
    const source=here('checks/'+id+'.json')
    if(existsSync(source))copyFileSync(source,new URL('check.json',archive))
   }
  }
  mkdirSync(dir,{recursive:true})
  for(const [k,img] of Object.entries(pictures))writeFileSync(new URL(k+'.webp',dir),Buffer.from(img,'base64'))
  writeFileSync(new URL('thumb.webp',dir),Buffer.from(thumb,'base64'))
  writeFileSync(here('checks/'+id+'.json'),JSON.stringify(data))
  console.log(id,data.pass,data.change,data.rows[0].limited,data.onset,Math.min(...data.rows.flatMap(r=>r.fullEach)))
 }
})
