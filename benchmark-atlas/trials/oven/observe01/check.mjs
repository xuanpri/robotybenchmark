import {laboratory} from '../../../tools/browser.mjs'
import assert from 'node:assert/strict'
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('review.html',import.meta.url).href)
 console.log(await page.evaluate(async()=>{
  let count=0
  for(const metric of ['correct','joint','mae']){
   $('metric').value=metric;plot()
   if(document.querySelectorAll('circle').length!==16)throw Error('chart')
  }
  for(const a of rows){
   round=a.round;c=a.chain;load()
   if($('examples').querySelectorAll('img').length!==5*(round-1))throw Error('feedback')
   $('mirror').click()
   if(rows[idx].truth===a.truth||rows[idx].pair!==a.pair)throw Error('pair')
   $('mirror').click()
   for(let t=0;t<6;t++){
    $('frames').children[t].click();await $('hero').decode()
    if($('hero').naturalWidth!==512||!$('hero').src.endsWith(path(a,t)))throw Error('image')
    count++
   }
  }
  return count
 }))
 assert.deepEqual(errors,[])
})
