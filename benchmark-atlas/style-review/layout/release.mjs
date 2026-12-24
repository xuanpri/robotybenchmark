import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync,copyFileSync,renameSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const dir='style-review/layout/',active=dir+'active.json',ids=JSON.parse(readFileSync(active))
const pages=stage=>execFileSync('python3',['-c',`import sys,json
sys.path.insert(0,'collection')
from build import write_pages,Path
s=Path(sys.argv[1])
write_pages(s,json.loads((s/'inventory.json').read_text()),json.loads((s/'published.json').read_text()),(s/'app.bundle').read_text())`,stage])
await laboratory(async page=>{
 await page.unroute('**/*')
 page.on('pageerror',e=>console.error(e.message))
 for(const n of process.argv.slice(2)){
  const stage=mkdtempSync(resolve('collection/.preview-')),prev=readFileSync(active)
  const next=[...new Set([...ids,n])].sort()
  try{
   writeFileSync(active,JSON.stringify(next)+'\n')
   copyFileSync('collection/inventory.json',stage+'/inventory.json')
   copyFileSync('batches/completion/published.json',stage+'/published.json')
   execFileSync('node',['batches/completion/candidate.mjs',stage])
   pages(stage)
   for(const grade of ['L1','L2']){
    const id=n+'-'+grade
    await page.goto(pathToFileURL(stage+'/gallery.html').href+'#'+id)
    await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&+document.querySelector('#time').max>0,id)
    const frames=await page.evaluate(()=>{
     const end=+document.querySelector('#time').max
     return [0,Math.floor(end/2),end].map(t=>{
      Atlas.seek(t)
      const picture=eye=>document.querySelector('#'+eye).toDataURL('image/webp',.90)
      return {time:t/4,full:picture('full'),limited:picture('limited'),clock:document.querySelector('#clock').textContent}
     })
    })
    if(!frames[2].clock.includes('success'))throw Error(id)
    writeFileSync(dir+id+'.json',JSON.stringify(frames))
    writeFileSync(dir+id+'.webp',Buffer.from(frames[0].full.split(',')[1],'base64'))
   }
   pages(stage)
   await page.goto(pathToFileURL(stage+'/gallery-review.html').href+'#'+n+'-L2')
   await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&document.querySelector('#note')&&document.querySelectorAll('.card').length===104,n+'-L2')
   for(const f of ['app.bundle','gallery-review.html','gallery.html'])renameSync(stage+'/'+f,'collection/'+f)
   ids.splice(0,ids.length,...next)
   console.log(new Date().toISOString(),n,'L1 L2 success')
  }catch(e){writeFileSync(active,prev);throw e}finally{rmSync(stage,{recursive:true,force:true})}
 }
})
