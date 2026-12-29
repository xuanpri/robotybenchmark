import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('requestfailed',q=>errors.push(q.url()))
 await p.goto(new URL('review.html#01',import.meta.url).href)
 for(let s=1;s<=52;s++){
  const id=String(s).padStart(2,'0')
  await p.selectOption('#scene',id)
  await p.waitForFunction(id=>document.querySelector('#title').textContent.startsWith(id),id)
  for(let i=0;i<4;i++){
   await p.selectOption('#mode',{index:i});await p.selectOption('#group',{index:i})
   if(i===1)await p.selectOption('#anchor',{index:s%5})
   await p.locator('#times button').nth(i===0?4:s%5).click()
   const n=await p.evaluate(async()=>{const a=[...document.images];await Promise.all(a.map(x=>x.decode()));return a.filter(x=>x.naturalWidth===512&&x.naturalHeight===320).length})
   assert.equal(n,4)
  }
 }
 const count=await p.locator('#miss option').count()
 assert.equal(count,21)
 for(let i=1;i<count;i++){
  await p.selectOption('#miss',{index:i})
  await p.waitForFunction(()=>document.querySelector('#proof').textContent.includes('修正后预测'))
  assert.ok((await p.locator('#proof').innerText()).startsWith('通过'))
  assert.equal(await p.locator('#scene').inputValue(),(await p.locator('#miss option').nth(i).getAttribute('value')).slice(0,2))
  await p.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())))
 }
 console.log(count-1,'counterexamples checked')
 assert.deepEqual(errors,[]);console.log('52 scenes × 4 comparison modes decoded')
}finally{await browser.close()}
