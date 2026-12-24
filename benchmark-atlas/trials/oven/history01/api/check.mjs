import {laboratory} from '../../../../tools/browser.mjs'
import assert from 'node:assert/strict'
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('review.html',import.meta.url).href)
 console.log(await page.evaluate(async()=>{
  let n=0
  for(const row of rows){
   $('pick').value=row.id;load()
   if(!r.id||!$('prompt').textContent)throw Error('missing trial')
   for(let j=0;j<r.frames.length;j++){
    draw(j);await $('frame').decode()
    if($('frame').naturalWidth!==512)throw Error('resolution')
    n++
   }
   $('swap').click()
   if(r.view===row.view||r.seed!==row.seed||r.level!==row.level)throw Error('wrong comparison')
  }
  return [rows.length,n]
 }))
 assert.deepEqual(errors,[])
})
