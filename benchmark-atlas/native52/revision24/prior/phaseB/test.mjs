import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('review.html',import.meta.url).href)
 assert.equal(await p.locator('#scene option').count(),52)
 for(const [state,count] of [['确认问题',0],['需复看',0],['未检出',52]]){
  await p.selectOption('#filter',state)
  assert.equal(await p.locator('#scene option').count(),count)
  if(!count){assert.equal(await p.locator('#trial option').count(),0);continue}
  await p.click('#next')
  await p.evaluate(async()=>{await Promise.all([...document.images].map(x=>x.decode()))})
  assert.equal(await p.locator('img').count(),5)
 }
 assert.deepEqual(errors,[]);console.log('file:// review OK')
}finally{await browser.close()}
