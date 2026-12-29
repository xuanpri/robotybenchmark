import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const dep=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
const browser=await dep('playwright').chromium.launch()
try{
 const p=await browser.newPage()
 await p.goto(new URL('index.html',import.meta.url).href)
 await p.evaluate(()=>document.fonts.ready)
 const n=async k=>assert.equal(await p.locator('article').count(),k)
 await n(52)
 await p.selectOption('#filter','Pilot');await n(10)
 await p.selectOption('#filter','实验样例');await n(2)
 await p.fill('#q','27');await n(1)
 await p.click('#expand')
 assert.equal(await p.locator('details[open]').count(),1)
 assert.match(await p.locator('details').innerText(),/水分表/)
 console.log('52 rows, 10 pilot, 2 examples, search and expand OK')
}finally{await browser.close()}
