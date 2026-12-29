import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 for(const suffix of ['','-review']){
  await p.goto(new URL('../../gallery-52'+suffix+'.html#31-L2',import.meta.url).href)
  await p.selectOption('#group','N3D1P1');await p.selectOption('#trial','8')
  await p.evaluate(()=>{const o=document.querySelector('#xpSlider');o.value='4';o.dispatchEvent(new Event('input'))})
  await p.click('#e1Link');await p.waitForSelector('#limited')
  assert.equal(await p.inputValue('#time'),'4')
  assert.match(await p.locator('#limited').getAttribute('src'),/31\/N3D1P1\/8\/4.png/)
 }
 await p.evaluate(async()=>{
  if(ids.length!==52||all.length!==2912)throw Error('counts')
  for(const s of ids){
   choose(s);if(el('task').length!==56)throw Error('incomplete')
   for(const k of [0,55]){
    el('task').value=k;view()
    for(const j of [0,3,4]){
     show(j)
     await Promise.all(['full','limited'].map(async id=>{const img=el(id);await img.decode();if(img.naturalWidth!==512||img.naturalHeight!==320)throw Error(img.src)}))
    }
   }
  }
 })
 await p.click('#play');await p.waitForFunction(()=>document.querySelector('#time').value==='4'&&!timer)
 if(await p.isEnabled('#fail'))await p.click('#fail')
 await p.fill('#note','test');await p.reload()
 assert.deepEqual(errors,[])
 console.log('Both galleries, deep links, 52 sites, 624 decoded views, playback and controls OK')
}finally{await browser.close()}
