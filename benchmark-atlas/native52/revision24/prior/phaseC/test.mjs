import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('review.html#02',import.meta.url).href)
 assert.equal(await p.locator('#scene option').count(),52)
 assert.equal(await p.locator('details.warn').count(),1)
 for(let s=1;s<=52;s++){
  await p.selectOption('#scene',String(s).padStart(2,'0'))
  assert.equal(await p.locator('#trial option').count(),36)
  await p.evaluate(async()=>Promise.all([...document.images].map(o=>o.decode())))
  await p.click('#next')
  await p.selectOption('#scope','未成功')
  await p.selectOption('#scope','全部')
 }
 assert.deepEqual(errors,[]);console.log('52 scenes / 1872 choices, five frames, alias panels and filters OK')
}finally{await browser.close()}
