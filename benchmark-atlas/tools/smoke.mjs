import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {root} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const results=[],videos=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:920}})
 const errors=[];page.on('pageerror',err=>errors.push(String(err)))
 await page.route(/^https?:/,route=>route.abort())
 await page.goto(pathToFileURL(root+'gallery-v1.html').href)
 assert.equal(await page.locator('#cards button').count(),22)
 for(const i of [0,19,20,21]){
  await page.locator('.card').nth(i).click()
  const name=await page.locator('#english').textContent()
  await page.click('#wait')
  const tok=await page.locator('#clock').textContent()
  for(const mode of ['full','limited','debug','dual'])await page.selectOption('#camera',mode)
  assert.equal(await page.locator('#clock').textContent(),tok)
  await page.selectOption('#seed','1');await page.click('#oracle')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.includes('成功'),null,{timeout:60000})
  const outcome=await page.locator('#clock').textContent();await page.locator('#timeline').fill('0')
  assert.ok((await page.locator('#clock').textContent()).startsWith('T 0 /'))
  await page.click('#reset')
  const resetTime=await page.locator('#clock').textContent()
  if(i===0){
   await page.click('#play');await page.waitForFunction(()=>!document.querySelector('#clock').textContent.startsWith('T 0 /'))
   await page.click('#pause')
   while(await page.locator('#choices button').first().isDisabled())await page.click('#wait')
   await page.locator('#choices button').first().click()
   assert.ok(await page.locator('#wait').isDisabled())
  }
  assert.ok(resetTime.startsWith('T 0 /'))
  await page.click('#close');results.push({name,outcome})
 }
 await page.selectOption('#levels','2');assert.equal(await page.locator('.card').count(),10)
 await page.selectOption('#levels','all');await page.locator('#search').fill('dock');assert.equal(await page.locator('.card').count(),2)
 await page.locator('#search').fill('')
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#cards img')].filter(im=>im.complete).every(im=>im.naturalWidth>0)))
 await page.evaluate(()=>document.fonts.ready)
 assert.ok(await page.evaluate(()=>document.fonts.check('15px AtlasCJK','灌溉')))
 await page.screenshot({path:root+'evidence/gallery.png'});assert.deepEqual(errors,[])
 for(const row of await page.evaluate(()=>window.release.rows)){
  const result=await page.evaluate(async row=>{
   const vid=document.createElement('video');vid.muted=true;vid.preload='auto'
   const ready=new Promise((resolve,reject)=>{vid.onloadeddata=resolve;vid.onerror=()=>reject(Error('Video decode failed'))})
   vid.src='evidence/levels/'+row.id+'-'+row.level+'/oracle.webm'
   await ready
   const sought=new Promise((resolve,reject)=>{vid.onseeked=resolve;vid.onerror=reject})
   vid.currentTime=Math.max(0,vid.duration-.2);await sought
   const result={id:row.id,level:row.level,width:vid.videoWidth,height:vid.videoHeight,seconds:vid.duration}
   vid.removeAttribute('src');vid.load();return result
  },row)
  assert.equal(result.width,1088);assert.equal(result.height,384)
  const trace=JSON.parse(readFileSync(root+'evidence/levels/'+row.id+'-'+row.level+'/oracle.json'))
  const fps=row.id==='fire'?1:2
  assert.ok(Math.abs(result.seconds-(trace.packets.at(-1).tick+1)/fps)<.05)
  videos.push(result)
 }
 writeFileSync(root+'embodied-v2/evidence/logs/gallery-v1-test.json',JSON.stringify({browser:browser.version(),results,videos,errors},null,2))
 console.log(results)
}finally{await browser.close()}
