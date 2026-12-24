import {laboratory} from '../../tools/browser.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL(process.argv[2] || 'review.html',import.meta.url).href)
 const tasks=await page.locator('#task option').evaluateAll(os=>os.map(o=>o.value))
 assert.equal(tasks.length,20)
 for(const task of tasks){
  await page.selectOption('#task',task)
  for(const level of ['L1','L2']){
   await page.selectOption('#level',level)
   assert((await page.locator('#title').innerText()).startsWith(task+'-'+level))
   assert(await page.locator('#time').evaluate(t=>+t.max>0))
   await page.locator('#markers button').last().click()
   assert.match(await page.locator('#clock').innerText(),/success/)
  }
 }
 await page.selectOption('#task','10')
 const pixels=()=>page.locator('canvas').evaluateAll(cs=>cs.map(c=>c.toDataURL()))
 const before=await pixels()
 await page.locator('#next').click()
 await page.locator('#note').fill('检查货件')
 await page.locator('#play').click()
 await page.waitForFunction(()=>+document.querySelector('#time').value>3)
 await page.locator('#note').focus()
 const after=await pixels();assert(before.every((v,i)=>v!==after[i]))
 await page.locator('#entries button').click();assert.equal(await page.locator('#note').inputValue(),'检查货件')
 await page.reload();await page.selectOption('#task','10');await page.selectOption('#level','L2');await page.locator('#entries button').click()
 const pending=page.waitForEvent('download');await page.locator('#export').click()
 const file=await pending;const {annotations:[note]}=JSON.parse(await readFile(await file.path(),'utf8'))
 assert.equal(note.id,'10-L2');assert.equal(note.seconds,.25);assert.equal(note.level,'L2')
 for(const task of ['10','04']){
  await page.selectOption('#task',task);await page.selectOption('#mode','manual')
  assert.equal(await page.locator('#time').inputValue(),'0')
  await page.locator('#actions button').first().click()
  await page.waitForFunction(()=>+document.querySelector('#time').value>0)
 }
 assert.deepEqual(errors,[]);console.log('40 level replays reached success. Playback, two cameras, manual controls, grade and frame-bound notes verified.')
})
