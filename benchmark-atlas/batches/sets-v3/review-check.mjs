import {laboratory} from '../../tools/browser.mjs'
import {mkdtemp,copyFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
await laboratory(async page=>{
 await page.unroute('**/*');const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const standalone=join(await mkdtemp(join(tmpdir(),'atlas-review-')),'review-images.html')
 await copyFile(new URL('review-images.html',import.meta.url),standalone)
 await page.goto(pathToFileURL(standalone).href)
 for(const blind of [false,true]){
  await page.locator('#blind').setChecked(blind)
  for(const key of await page.locator('#task option').evaluateAll(os=>os.map(o=>o.value))){
   await page.selectOption('#task',key)
   const ok=await page.locator('figure img').evaluateAll(async list=>{await Promise.all(list.map(i=>i.decode()));return list.length===6&&list.every(i=>i.naturalWidth===512&&i.naturalHeight===320)})
   assert(ok,key)
  }
 }
 await page.selectOption('#task','10');await page.locator('#blind').setChecked(false)
 const input=page.locator('textarea').nth(5);await input.fill('核对最后决策帧')
 await page.selectOption('#task','17');assert.equal(await input.inputValue(),'')
 await page.selectOption('#task','10');assert.equal(await input.inputValue(),'核对最后决策帧')
 await page.locator('#blind').setChecked(true);assert.equal(await input.inputValue(),'')
 await page.reload();assert.equal(await input.inputValue(),'核对最后决策帧')
 const pending=page.waitForEvent('download');await page.locator('#export').click()
 const download=await pending,doc=JSON.parse(await readFile(await download.path(),'utf8'))
 assert.equal(doc.annotations.length,1)
 const entry=doc.annotations[0];assert.equal(entry.source,'review/after/10-decision.png');assert.equal(entry.text,'核对最后决策帧');assert.equal(entry.seconds,4)
 await input.fill('');assert(await page.locator('#export').isDisabled())
 await page.goto(new URL('review-images.html',import.meta.url).href)
 assert.deepEqual(errors,[]);console.log('Archive images and annotations verified.')
})
