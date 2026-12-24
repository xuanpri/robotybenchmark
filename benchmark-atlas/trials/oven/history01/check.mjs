import {laboratory} from '../../../tools/browser.mjs'
import assert from 'node:assert/strict'
await laboratory(async p=>{
 await p.unroute('**/*')
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('pair.html',import.meta.url).href)
 for(const l of ['1','2'])for(const v of ['limited','full']){
  await p.selectOption('#lev',l);await p.selectOption('#eye',v)
  for(let i=0;i<5;i++){
   await p.locator('button').nth(i).click()
   await p.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())))
   assert(await p.evaluate(()=>[...document.images].every(im=>im.naturalWidth===512)))
  }
 }
 await p.goto(new URL('review.html',import.meta.url).href)
 assert.equal(await p.locator('details').count(),32)
 await p.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})))
 assert.deepEqual(errors,[])
 console.log('20 comparisons, 32 replays, all images loaded')
})
