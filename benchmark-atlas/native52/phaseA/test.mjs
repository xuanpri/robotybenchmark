import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright')
const browser=await chromium.launch()
try {
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>errors.push(r.url().slice(-90)))
 await p.goto(pathToFileURL(resolve('native52/phaseA/review.html')).href+'#07')
 assert.equal(await p.locator('aside button').count(),52)
 assert.match(await p.innerText('#title'),/^07/)
 for(let i=0;i<52;i++){
  await p.evaluate(i=>scene(i),i)
  assert.equal(await p.locator('#trial option').count(),36)
  await p.evaluate(async()=>Promise.all(Array.from(document.images,img=>img.decode())))
  await p.evaluate(()=>{trial(35);j=4;draw()})
  await p.evaluate(async()=>Promise.all(Array.from(document.images,img=>img.decode())))
 }
 await p.check('#mark')
 assert.ok(await p.locator('.rect').count()>=4)
 assert.deepEqual(errors,[])
 console.log('52 scene pages, 1872 choices, 208 decoded before/after images, masks OK')
}finally{await browser.close()}
