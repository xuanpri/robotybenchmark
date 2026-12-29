import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 for(const suffix of ['', '-review']){
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#01-L2',import.meta.url).href)
  await p.waitForSelector('#group')
  await p.selectOption('#group','N3D1P1')
  await p.selectOption('#trial','4')
  await p.click('#steps [value="2"]')
  await p.evaluate(async()=>{const a=document.querySelector('#sample');await a.decode();if(!a.src.includes('/oven/base/01/full/N3D1P1/4/2.png'))throw Error(a.src)})
  assert.ok((await p.getAttribute('#r1Link','href')).endsWith('oven/review.html#01-13'))
  assert.equal(await p.locator('#xpNote').count(),Number(Boolean(suffix)))
 }
 await p.goto(new URL('./review.html#01-13',import.meta.url).href)
 assert.equal(await p.inputValue('#pair'),'13')
 await p.click('#next');assert.equal(await p.inputValue('#pair'),'14')
 await p.click('#play');await p.locator('#grid img').first().click();await p.waitForSelector('dialog[open]');await p.keyboard.press('Escape')
 await p.evaluate(async()=>{
  for(let i=0;i<18;i++){
   draw(i);const imgs=[...document.querySelectorAll('#grid img')]
   if(imgs.length!==20)throw Error('images')
   await Promise.all(imgs.map(async im=>{await im.decode();if(im.naturalWidth!==512||im.naturalHeight!==320)throw Error(im.src)}))
  }
 })
 assert.deepEqual(errors,[])
 console.log('Both galleries, 18 pairs, 360 images, playback, step controls, dialog and E3 deep link passed.')
}finally{await browser.close()}
