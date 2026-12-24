import {laboratory} from '../../tools/browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {copyFileSync,mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=name=>pathToFileURL(resolve(name)).href
await laboratory(async (page,version)=>{
 const errors=[]
 await page.unroute('**/*')
 page.on('pageerror',err=>errors.push(err.message))
 const dir=mkdtempSync(resolve(tmpdir(),'atlas-offline-'))
 let ids
 try{
  const standalone=resolve(dir,'02-logic.html')
  copyFileSync('style-review/02-logic.html',standalone)
  await page.goto(file(standalone)+'#35-L2')
  // Exercise the embedded WebP fallback separately from the live renderers.
  await page.evaluate(()=>{fallback=true;loadSheet()})
  await page.waitForFunction(()=>document.querySelectorAll('#list a').length===104&&img?.naturalWidth>0)
  ids=await page.locator('#list a').evaluateAll(as=>as.map(a=>a.hash.slice(1)))
  assert.equal(ids.length,104)
  for(const id of ids){
   await page.evaluate(id=>location.hash=id,id)
   await page.waitForFunction(id=>d.id===id&&!old&&img.naturalWidth===1536,id)
   for(const before of [false,true]){
    if(before)await page.click('#before')
    await page.evaluate(async before=>{
     await img.decode()
     if(old!==before||img.naturalWidth!==1536||img.naturalHeight<120*Math.ceil(rows().length/4))throw Error(d.id)
     for(const k of [0,d.now.at,rows().length-1]){
      seek(k)
      for(const eye of ['full','limited']){
       const pixels=$(eye).getContext('2d').getImageData(0,0,192,120).data
       if(!pixels.some((p,i)=>i%4===3&&p))throw Error(d.id+' blank '+eye+' '+k)
      }
     }
    },before)
   }
  }
  await page.evaluate(()=>location.hash='35-L2')
  await page.waitForFunction(()=>d.id==='35-L2'&&img.naturalWidth===1536)
  await page.click('#forward');await page.fill('#text','本地批注测试');await page.click('#save')
  await page.reload()
  await page.evaluate(()=>{fallback=true;loadSheet()})
  await page.waitForFunction(()=>document.querySelector('#saved').textContent.includes('本地批注测试'))
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#export')])
  const notes=JSON.parse(readFileSync(await download.path()))
  assert.equal(notes['35-L2'][0].tick,1)
  await page.click('#saved button')
  await page.click('#after')
  await page.waitForFunction(()=>img.naturalWidth===1536)
  await page.click('#play');await page.waitForTimeout(540);await page.click('#play')
  assert.ok(await page.evaluate(()=>t>=2))
  await page.selectOption('#grade','设计缺口');assert.equal(await page.locator('#list a').count(),0)
  await page.selectOption('#grade','本次修订');assert.equal(await page.locator('#list a').count(),4)
  await page.selectOption('#grade','')
  await page.evaluate(()=>{seek(16);scrollTo(0,0)})
  await page.screenshot({path:'/tmp/atlas-logic-review.png'})
 }finally{rmSync(dir,{recursive:true,force:true})}
 for(const [name,id] of [['gallery','36-L2'],['gallery-review','10-L2']]){
  await page.goto(file('collection/'+name+'.html')+'#'+id)
  await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&document.querySelectorAll('.card').length===104,id)
  assert.equal(!!await page.$('#note'),name.endsWith('review'))
  await page.locator('#marks button').filter({hasText:'持续遮挡开始'}).click()
  assert.ok(await page.evaluate(()=>Atlas.anchor().tick>4))
  await page.selectOption('#mode','manual')
  await page.waitForFunction(()=>document.querySelectorAll('#actions button').length>0)
  await page.locator('#actions button').first().click()
  await page.waitForFunction(()=>Atlas.anchor().tick>=1)
  await page.selectOption('#mode','oracle')
  await page.evaluate(()=>Atlas.seek(+document.querySelector('#time').max))
  assert.match(await page.textContent('#clock'),/success/)
 }
 assert.deepEqual(errors,[])
 writeFileSync('style-review/logic/browser.json',JSON.stringify({version,ids,standalone:true,images:ids.length*2,notesReload:true,notesExport:true,manual:['36-L2','10-L2'],errors},null,1))
 console.log('104 detail pages · 208 sheets · annotation reload, download and two interactive gallery checks OK')
})
