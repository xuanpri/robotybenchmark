import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync,copyFileSync,renameSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const pages=stage=>execFileSync('python3',['-c',`import sys,json
sys.path.insert(0,'collection')
from build import write_pages,Path
s=Path(sys.argv[1])
write_pages(s,json.loads((s/'inventory.json').read_text()),json.loads((s/'published.json').read_text()),(s/'app.bundle').read_text())`,stage])
const dir='style-review/logic/',stage=mkdtempSync(resolve('collection/.logic-'))
const ids=JSON.parse(readFileSync('collection/inventory.json')).map(it=>it.id)
const results={},errors=[]
try{
 copyFileSync('collection/inventory.json',stage+'/inventory.json')
 copyFileSync('batches/completion/published.json',stage+'/published.json')
 execFileSync('node',['batches/completion/candidate.mjs',stage])
 pages(stage)
 const pending=[...ids]
 await Promise.all(Array.from({length:4},()=>laboratory(async page=>{
  await page.unroute('**/*')
  page.on('pageerror',e=>errors.push(e.message))
  while(pending.length){
   const id=pending.shift(),audit=JSON.parse(readFileSync(dir+'final/'+id+'.json'))
   await page.goto(pathToFileURL(stage+'/gallery.html').href+'#'+id)
   await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&+document.querySelector('#time').max>0,id)
   const r=await page.evaluate(k=>{
    const end=+document.querySelector('#time').max,clock=()=>document.querySelector('#clock').textContent
    Atlas.seek(0)
    const image=document.querySelector('#full').toDataURL('image/webp',.91)
    Atlas.seek(k)
    const mid=Atlas.anchor().tick
    Atlas.seek(end)
    return {image,mid,end,clock:clock(),actions:document.querySelectorAll('#marks button').length}
   },audit.decision)
   if(r.end!==audit.rows.length-1||!r.clock.includes('success')||r.mid!==audit.decision||r.actions<audit.plan.length)throw Error(id+' timeline mismatch')
   if(process.argv.length===2||process.argv.slice(2).includes(id))writeFileSync(dir+'covers/'+id+'.webp',Buffer.from(r.image.split(',')[1],'base64'))
   delete r.image;results[id]=r;console.log(id,r.clock)
  }
 })))
 if(errors.length||Object.keys(results).length!==104)throw Error('Incomplete verification '+errors.join(','))
 pages(stage)
 await laboratory(async page=>{
  await page.unroute('**/*')
  for(const f of ['gallery.html','gallery-review.html']){
   await page.goto(pathToFileURL(stage+'/'+f).href+'#52-L2')
   await page.waitForFunction(()=>window.Atlas?.anchor()?.id==='52-L2'&&document.querySelectorAll('.card').length===104)
   if(!!await page.$('#note')!==f.includes('review'))throw Error('Review controls '+f)
  }
 })
 writeFileSync(dir+'published.json',JSON.stringify(Object.fromEntries(ids.map(id=>[id,results[id]])),null,1))
 for(const f of ['app.bundle','gallery-review.html','gallery.html'])renameSync(stage+'/'+f,'collection/'+f)
 console.log('Published both galleries')
}finally{rmSync(stage,{recursive:true,force:true})}
