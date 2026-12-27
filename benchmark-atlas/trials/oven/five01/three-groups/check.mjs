import {laboratory} from '../../../../tools/browser.mjs'
import assert from 'node:assert/strict'
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('review.html',import.meta.url).href)
 console.log(await page.evaluate(async()=>{
  if(document.querySelectorAll('circle').length!==48)throw Error('chart')
  let n=0
  for(const a of rows){
   $('rounds').rows[a.round-1].click()
   $('questions').children[a.chain-1].click()
   if($('history').querySelectorAll('img').length!==4*(a.round-1))throw Error('wrong history')
   for(let i=0;i<=4;i++){
    $('frames').children[i].click();await $('pic').decode()
    if(!$('pic').src.endsWith(path(a,i===4?'gold':i))||$('pic').naturalWidth!==512)throw Error('frame')
    n++
   }
  }
  return n
 }))
 assert.deepEqual(errors,[])
})
