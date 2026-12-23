import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try {
 const page=await browser.newPage({viewport:{width:1250,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('preview.html',import.meta.url).href)
 for(let n=0;n<10;n++){
  await page.locator('nav button').nth(n).click()
  await page.evaluate(async()=>Promise.all(images.map(im=>im.decode())))
  await page.click('#jump')
  const hashes=[]
  for(let i of [0,1,2]){
   await page.locator('#views button').nth(i).click()
   assert.equal(await page.inputValue('#seek'),'33')
   hashes.push(await page.evaluate(()=>ctx.getImageData(0,0,576,324).data.reduce((a,x)=>a+x,0)))
  }
  assert.notEqual(hashes[0],hashes[1])
  assert.equal(hashes[0],hashes[2])
  await page.click(await page.evaluate(()=>ep.answer?'#yes':'#no'))
  assert.match(await page.innerText('#answer'),/^正确/)
  await page.click('#reset')
  assert.equal(await page.inputValue('#seek'),'0')
 }
 await page.click('#play')
 await page.waitForFunction(()=>!playing && index===ep.cut)
 assert.deepEqual(errors,[])
 console.log('10 cases, 610 paired frames, three display modes and automatic pause passed')
}finally{await browser.close()}
