import {laboratory} from '../../tools/browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
await laboratory(async page=>{
 await page.unroute('**/*')
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,180))})
 await page.goto(pathToFileURL(resolve('style-review/02-logic.html')).href+'#35-L2')
 await page.evaluate(()=>{if(fallback)throw Error('fallback');$('largeF').click();seek(4)})
 await page.screenshot({path:'/tmp/atlasHD.png'})
 for(const id of ['01-L1','04-L2','05-L2','36-L2','10-L1','15-L2','19-L2','39-L2','52-L2']){
  console.log(id,await page.evaluate(id=>{
   location.hash=id;openLevel()
   if(id==='19-L2'){
    seek(52);$('before').click()
    if(t!==44)throw Error('lock replay boundary')
   }
   for(const el of ['before','after']){
    $(el).click();seek(d.now.at)
    if(fallback)throw Error('fallback')
    for(const eye of ['full','limited']){
     const pixels=$(eye).getContext('2d').getImageData(800,500,300,200).data
     if(!pixels.some((p,i)=>i%4===3&&p))throw Error('empty '+eye)
    }
   }
   if(id==='19-L2'){
    seek(40)
    if(fallback||t!==40)throw Error('lock sailing')
   }
   return $('clock').textContent
  },id))
 }
})
