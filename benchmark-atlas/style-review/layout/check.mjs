import {laboratory} from '../../tools/browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve('style-review/01-layout-revised.html')).href)
 assert.equal(await page.locator('article').count(),42)
 await page.selectOption('#rank','')
 assert.equal(await page.locator('article').count(),52)
 await page.selectOption('#grade','L1')
 await page.selectOption('#moment','1')
 await page.selectOption('#view','limited')
 await page.fill('#query','05')
 await page.locator('article').first().locator('textarea').fill('check')
 await page.selectOption('#grade','L2')
 assert.equal(await page.locator('article textarea').first().inputValue(),'check')
 await page.locator('figure img').first().click()
 assert(await page.locator('dialog').isVisible())
 console.log('review page filters, notes and zoom OK')
 for(const file of ['gallery.html','gallery-review.html']){
  await page.goto(pathToFileURL(resolve('collection/'+file)).href+'#05-L2')
  for(const id of ['05-L2','11-L1','32-L2','47-L1','49-L2','52-L2']){
   await page.goto('about:blank')
   await page.goto(pathToFileURL(resolve('collection/'+file)).href+'#'+id)
   await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&+document.querySelector('#time').max>0,id)
   const samples=JSON.parse(readFileSync('style-review/layout/'+id+'.json'))
   const match=await page.evaluate(samples=>samples.every(f=>{
    Atlas.seek(f.time*4)
    return ['full','limited'].every(k=>document.getElementById(k).toDataURL('image/webp',.90)===f[k])
   }),samples)
   console.log(file,id,match?'exact':'compare decoded pixels')
   if(!match)errors.push(id)
  }
  console.log(file,'six replay spot checks OK')
 }
 assert.deepEqual(errors,[])
})
