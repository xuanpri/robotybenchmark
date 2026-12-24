import {laboratory} from '../../tools/browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
await laboratory(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.unroute('**/*')
 await page.goto(pathToFileURL(resolve('01-review.html')).href)
 const count=await page.evaluate(async()=>{
 let n=0
 for(const world of document.querySelectorAll('#world button')){
  world.click()
  for(const tick of document.querySelectorAll('#ticks button')){
   tick.click()
   for(const id of ['f','l']){
    const im=document.getElementById(id);await im.decode()
    if(im.naturalWidth!==512||im.naturalHeight!==320)throw Error(id)
    n++
   }
  }
  for(const v of [0,1])for(const eye of [0,1]){
   document.querySelector('#trial').selectedIndex=v
   document.querySelector('#eye').selectedIndex=eye
   document.querySelector('#eye').onchange()
   for(const id of ['ok','bad']){await document.getElementById(id).decode();n++}
  }
 }
 return n
 })
 if(errors.length||count!==72)throw Error(errors.join(','))
 console.log(count,'image displays checked, zero page errors')
})
