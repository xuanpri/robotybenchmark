import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try {
for(const review of [false,true]){
 const p=await browser.newPage({viewport:{width:1410,height:971}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>errors.push(r.url().slice(-90)))
 const name=review?'gallery-52-review.html':'gallery-52.html'
 await p.goto(pathToFileURL(resolve(name)).href)
 assert.equal(await p.locator('.card:visible').count(),52)
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('.card[data-grade=L2] img')].map(i=>{i.loading='eager';return i.decode()})))
 if(!review)await p.screenshot({path:'native52/evidence/gallery.png'})
 for(const id of ['01','03','22','27','36','45','49','52']){
  await p.evaluate(s=>location.hash=s+'-L2',id)
  await p.waitForFunction(s=>document.getElementById('title').textContent.startsWith(s+'-L2')&&!!document.getElementById('sample'),id)
  await p.check('#compare')
  await p.evaluate(()=>document.querySelector('#refImage').decode())
  assert.ok(await p.isVisible('#ref'))
  await p.uncheck('#compare')
  for(const group of ['N2D1P0','N2D1P1','N3D1P0','N3D1P1']){
   await p.selectOption('#group',group)
   await p.selectOption('#trial','8')
   await p.locator('#steps button').last().click()
   const url=await p.evaluate(async()=>{const a=document.querySelector('#sample');await a.decode();return a.src})
   assert.ok(url.includes('/'+id+'/')&&url.includes('/'+group+'/8/'))
  }
  if(await p.isVisible('#findSmall')){
   await p.click('#findSmall')
   assert.match(await p.innerText('#nativeTime'),/小目标复核/)
  }
  if(id==='03')assert.equal(await p.isVisible('#findSmall'),false)
  if(review&&id==='01'){
   await p.fill('#xpNote','本地自动化测试')
   const pending=p.waitForEvent('download')
   await p.click('#xpSave')
   assert.equal((await pending).suggestedFilename(),'atlas52-full-notes.json')
   await p.fill('#xpNote','')
  }
  await p.evaluate(()=>Atlas.seek(4))
  assert.equal(await p.evaluate(()=>Atlas.anchor().tick),4)
 }
 assert.deepEqual(errors,[])
 console.log(name,'52 covers / 8 details / 32 configuration switches / native clock / review',review,'OK')
 await p.close()
}
} finally{await browser.close()}
