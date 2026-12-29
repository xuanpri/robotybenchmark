import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('./review.html#32-9',import.meta.url).href)
 assert.equal(await p.inputValue('#site'),'32')
 await p.click('#next');assert.equal(await p.inputValue('#pair'),'10')
 await p.click('#back');await p.click('#play');await p.waitForFunction(()=>document.querySelector('dialog b')?.textContent.includes('1 秒'))
 await p.keyboard.press('Escape')
 await p.evaluate(async()=>{
  if(keys.length!==52)throw Error('sites')
  for(const sid of keys){
   for(const i of [0,17]){
    choose(sid,i)
    if(pair.length!==18)throw Error('pairs')
    const imgs=grid.querySelectorAll('img')
    if(imgs.length!==16)throw Error('images')
    await Promise.all([...imgs].map(async im=>{await im.decode();if(im.naturalWidth!==512||im.naturalHeight!==320)throw Error(im.src)}))
   }
  }
 })
 for(const suffix of ['', '-review']){
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#34-L2',import.meta.url).href)
  await p.waitForSelector('#group')
  await p.selectOption('#group','N3D1P1')
  await p.selectOption('#trial','4')
  await p.click('#steps [value="2"]')
  await p.evaluate(async()=>{const a=document.querySelector('#sample');await a.decode();if(!a.src.includes('/r1/base/34/full/N3D1P1/4/2.png'))throw Error(a.src)})
  assert.ok((await p.getAttribute('#r1Link','href')).endsWith('34-13'))
  assert.equal(await p.locator('#xpNote').count(),Number(Boolean(suffix)))
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#01-L2',import.meta.url).href)
  await p.waitForSelector('#group')
  await p.evaluate(async()=>{const a=document.querySelector('#sample');await a.decode();if(a.src.includes('/r1/base/'))throw Error(a.src)})
 }
 assert.deepEqual(errors,[])
 console.log('52 sites, 936 selectors, 1664 images decoded. Deep link, playback, escape and step controls passed.')
}finally{await browser.close()}
