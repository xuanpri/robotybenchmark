import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const browser=await createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))('playwright').chromium.launch()
try{
 for(const review of [false,true]){
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(new URL('../../gallery-52'+(review?'-review':'')+'.html#01-L2',import.meta.url).href)
 assert.equal(await p.locator('a.card[data-grade="L2"] img[src*="native52/frames/"]').count(),52)
 for(let i=1;i<=52;i++){
 const id=String(i).padStart(2,'0')
 await p.evaluate(id=>location.hash=id+'-L2',id)
 await p.waitForFunction(id=>document.querySelector('#sample')?.src.includes('/frames/'+id+'/'),id)
 assert.equal(await p.locator('#xpNote').count(),Number(review))
 assert.equal(await p.locator('#trial option').count(),9)
 await p.selectOption('#group','N3D1P1');await p.selectOption('#trial','8')
 await p.evaluate(async()=>{const o=document.querySelector('#xpSlider');o.value='4';o.dispatchEvent(new Event('input'));await document.querySelector('#sample').decode()})
 assert.ok((await p.locator('#sample').getAttribute('src')).includes('/'+id+'/N3D1P1/8/4.png'))
 }
 if(review){
 await p.fill('#xpNote','本地回归测试')
 await p.selectOption('#trial','7');await p.selectOption('#trial','8')
 assert.equal(await p.inputValue('#xpNote'),'本地回归测试')
 }
 assert.deepEqual(errors,[]);await p.close();console.log('52 cards, 52 timelines, review='+review)
 }
}finally{await browser.close()}
