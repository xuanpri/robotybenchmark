import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('./review.html#15-9',import.meta.url).href)
 assert.equal(await p.inputValue('#site'),'15')
 await p.click('#next');assert.equal(await p.inputValue('#pair'),'10')
 await p.click('#back');await p.click('#play')
 await p.waitForFunction(()=>document.querySelector('dialog b')?.textContent.includes('5 秒'))
 await p.keyboard.press('Escape')
 await p.evaluate(async()=>{
  if(keys.length!==52)throw Error('sites')
  for(const s of keys){
   choose(s,0)
   if(!document.getElementById("stats").textContent.includes("固定方案")||(s==="18" && !document.getElementById("stats").textContent.includes("10/18")))throw Error("shortcut panel "+s)
   if(pair.length!==18)throw Error('pairs')
   for(let i=0;i<18;i++){
    pair.value=i;show()
    const imgs=grid.querySelectorAll('img')
    if(imgs.length!==20||!$('valid1').textContent.includes('@')||$('future').children.length<14)throw Error('incomplete '+s+i)
    await Promise.all([...imgs].map(async im=>{await im.decode();if(im.naturalWidth!==512||im.naturalHeight!==320)throw Error(im.src)}))
   }
  }
 })
 console.log('52 sites, 936 pairs, 18720 decoded frames. Playback through t=5, tables, step, dialog, and deep links passed.')
 for(const suffix of ['', '-review']){
  await p.goto(new URL('../../../gallery-52'+suffix+'.html#02-L2',import.meta.url).href)
  await p.waitForSelector('#group')
  await p.selectOption('#group','N3D1P1');await p.selectOption('#trial','4')
  await p.click('#steps [value="2"]')
  assert.ok((await p.getAttribute('#r1Link','href')).endsWith('sites/review.html#02-13'))
  assert.equal(await p.locator('#xpNote').count(),Number(Boolean(suffix)))
  assert.ok((await p.textContent('#solution')).includes('E3'))
  for(const id of ['01','27','36','47','52']){
   await p.goto(new URL('../../../gallery-52'+suffix+'.html#'+id+'-L2',import.meta.url).href)
   await p.waitForFunction(s=>document.getElementById('r1Link')?.href.includes((s==='01'?'oven':'sites')+'/review.html#'+s+'-'),id)
   await p.evaluate(async()=>await document.getElementById('sample').decode())
  }
 }
 assert.deepEqual(errors,[])
 console.log('Gallery and annotated gallery passed.')
}finally{await browser.close()}
