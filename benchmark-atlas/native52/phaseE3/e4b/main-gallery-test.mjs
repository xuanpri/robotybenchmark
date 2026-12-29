import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 for(const suffix of ['','-review']){
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#18-L2',import.meta.url).href)
  await p.waitForSelector('#group')
  await p.selectOption('#group','N3D1P1');await p.selectOption('#trial','4')
  assert.ok((await p.getAttribute('#r5Link','href')).endsWith('r5/test/summary.html#18-3-4'))
  assert.ok((await p.getAttribute('#e4bLink','href')).endsWith('e4b/test/summary.html#18-3-4'))
  assert.ok((await p.getAttribute('#currentLink','href')).endsWith('e4b/current/summary.html#18-3-4'))
  assert.equal(await p.locator('#r6Link').isVisible(),false)
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#28-L2',import.meta.url).href)
  await p.reload()
  await p.selectOption('#group','N2D1P1');await p.selectOption('#trial','7')
  assert.equal(await p.locator('#r6Link').isVisible(),true)
  assert.ok((await p.getAttribute('#r6Link','href')).endsWith('r6/test/summary.html#28-2-7'))
  assert.equal(await p.locator('#xpNote').count(),Number(Boolean(suffix)))
  await p.evaluate(async()=>await document.querySelector('#sample').decode())
 }
 await p.goto(new URL('../r4/counterexamples/index.html',import.meta.url).href)
 assert.equal(await p.locator('tbody tr').count(),160)
 await p.selectOption('#scope','group')
 assert.equal(await p.locator('tbody tr:visible').count(),46)
 await p.fill('#query','固定时间')
 assert.equal(await p.locator('tbody tr:visible').count(),18)
 assert.deepEqual(errors,[])
 console.log('Both galleries, annotation switch and held-out links OK. 160 previous counterexample records and filters OK.')
}finally{await browser.close()}
