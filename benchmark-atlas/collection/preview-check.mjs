import {laboratory} from '../tools/browser.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const here=n=>new URL(n,import.meta.url),thumbs=process.argv.includes('--capture')
if(thumbs)mkdirSync(here('thumbs'),{recursive:true})
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 for(const file of thumbs?['gallery.html']:['gallery.html','gallery-review.html']){
  await page.goto(here(file).href)
  if(!thumbs&&file==='gallery.html'){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/tmp/atlas-collection-screen.png'})}
  const ids=await page.locator('a.card').evaluateAll(list=>list.map(a=>a.hash.slice(1)));assert.equal(ids.length,JSON.parse(readFileSync(here('inventory.json'))).length)
  assert.equal(await page.locator('#note').count(),Number(file.includes('review')))
  for(const id of ids){
   await page.locator('a[href="#'+id+'"]').click()
   await page.waitForFunction(id=>document.querySelector('#title').textContent.startsWith(id),id)
   if(thumbs){
    const img=await page.locator('#full').evaluate(c=>c.toDataURL('image/webp',.87).split(',')[1]);writeFileSync(here('thumbs/'+id+'.webp'),Buffer.from(img,'base64'))
   }
   await page.locator('#time').evaluate(c=>{c.value=c.max;c.dispatchEvent(new Event('input'))})
   assert.match(await page.locator('#clock').innerText(),/success/)
   await page.locator('#mode').selectOption('manual')
   await page.locator('#actions button').first().click()
   assert(+(await page.locator('#time').getAttribute('max'))>0)
   await page.locator('a[href="#"]').click()
  }
  if(!thumbs){
   assert(await page.locator('.card img').evaluateAll(list=>list.every(img=>img.src.startsWith('data:image/webp;'))))
   await page.locator('#grade').selectOption('L2');assert.equal(await page.locator('.card:visible').count(),ids.length/2)
   if(file.includes('review')){
    await page.locator('a[href="#01-L2"]').click();await page.locator('#next').click()
    await page.locator('#note').fill('核对帧');await page.reload();await page.locator('#entries button').click()
    assert.equal(await page.locator('#note').inputValue(),'核对帧')
    const dl=page.waitForEvent('download');await page.locator('#export').click()
    const payload=JSON.parse(readFileSync(await (await dl).path()));assert.equal(payload.annotations[0].id,'01-L2');assert.equal(payload.annotations[0].tick,1)
   }
  }
  console.log(file,ids.length,'Oracle and manual entries OK')
 }
 assert.deepEqual(errors,[])
})
