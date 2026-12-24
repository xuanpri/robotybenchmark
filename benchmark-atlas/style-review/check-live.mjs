import {laboratory} from '../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const result=[],sites=process.argv.slice(2)
const ids=Array.from({length:76},(_,i)=>(15+Math.floor(i/2))+'-L'+(1+i%2)).filter(id=>sites.length?sites.includes(id.slice(0,2)):Number(id.slice(0,2))>=21)
await laboratory(async page=>{
 await page.unroute('**/*')
 for(const file of ['gallery.html','gallery-review.html']){
  for(const id of ids){
   const site=id.slice(0,2),grade=id.slice(-2)
   const sheet=readFileSync(new URL(site+'/'+grade+'-timeline.jpg',import.meta.url)).toString('base64')
   const thumb=readFileSync(new URL(site+'/'+id+'.webp',import.meta.url)).toString('base64')
   await page.goto(pathToFileURL(resolve('collection',file)).href+'#'+id)
   await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&Number(document.querySelector('#time')?.max)>0,id)
   assert.equal(await page.locator('.card[href="#'+id+'"] img').getAttribute('src'),'data:image/webp;base64,'+thumb)
   const checks=await page.evaluate(async sheet=>{
    const im=new Image();im.src='data:image/jpeg;base64,'+sheet;await im.decode()
    const canv=()=>{const c=document.createElement('canvas');c.width=300;c.height=94;return c.getContext('2d',{willReadFrequently:true})}
    const live=canv(),saved=canv(),range=document.querySelector('#time'),end=Number(range.max)
    return [0,Math.floor(end/2),end].map(t=>{
     range.value=t;range.dispatchEvent(new Event('input'))
     live.drawImage(document.querySelector('#full'),0,0,150,94);live.drawImage(document.querySelector('#limited'),150,0,150,94)
     saved.drawImage(im,t%4*300,Math.floor(t/4)*112,300,94,0,0,300,94)
     const a=live.getImageData(0,0,300,94).data,b=saved.getImageData(0,0,300,94).data
     let sum=0;for(let j=0;j<a.length;j+=4)for(let k=0;k<3;k++)sum+=Math.abs(a[j+k]-b[j+k])
     return {tick:t,rgbMAE:sum/(300*94*3)}
    })
   },sheet)
   result.push({file,id,checks})
   console.log(file,id,Math.max(...checks.map(c=>c.rgbMAE)).toFixed(2))
  }
 }
})
if(!sites.length)writeFileSync(new URL('live-verification.json',import.meta.url),JSON.stringify(result))
assert(result.every(r=>r.checks.every(c=>c.rgbMAE<6)),'Live thumbnails or camera frames differ from the staged evidence')
