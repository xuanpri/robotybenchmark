import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('./'+(process.env.RUN||'test')+'/summary.html#20-2-0',import.meta.url).href)
 assert.equal(await p.inputValue('#case'),'20-2-0')
 assert.equal(await p.locator('tbody tr').count(),52)
 await p.click('#next');assert.equal(await p.inputValue('#case'),'20-2-1')
 await p.click('#prev');if(await p.isEnabled('#fail'))await p.click('#fail')
 await p.evaluate(async()=>{
  if(keys.length!==936||(keys.some(failed)&&!failed(pair.value)))throw Error('cases')
  for(const key of keys){
   const r={id:key.slice(0,2)}
   choose(r.id,key)
   const images=[...document.querySelectorAll('#grid img')]
   if(images.length!==20)throw Error(r.id)
   await Promise.all(images.map(async im=>{await im.decode();if(im.naturalWidth!==512||im.naturalHeight!==320)throw Error(im.src)}))
  }
 })
 await p.locator('#grid img').first().click()
 await p.waitForSelector('dialog[open] img')
 await p.keyboard.press('Escape')
 assert.deepEqual(errors,[])
 console.log('52 rows, 936 pairs, all frames decoded in both eyes (18720 images), navigation, failure jump, deep link and zoom OK')
} finally {await browser.close()}
