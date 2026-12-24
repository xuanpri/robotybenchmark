import {laboratory} from '../tools/browser.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const source=new URL('baseline-20261224-132842/gallery.html',import.meta.url)
await laboratory(async page=>{
 await page.unroute('**/*')
 for(let n=21;n<=52;n++){
  const dir=new URL(n+'/before/',import.meta.url);mkdirSync(dir,{recursive:true})
  for(const level of ['L1','L2']){
   const id=n+'-'+level;await page.goto(source.href+'#'+id)
   await page.waitForFunction(id=>document.querySelector('#title').textContent.startsWith(id),id)
   const results=await page.evaluate(()=>{
    const e=document.querySelector('#time'),end=Number(e.max),c=document.createElement('canvas')
    c.width=1200;c.height=Math.ceil((end+1)/4)*112
    const g=c.getContext('2d');g.fillStyle='#f4efe7';g.fillRect(0,0,c.width,c.height)
    for(let j=0;j<=end;j++){e.value=j;e.dispatchEvent(new Event('input'))
     const x=j%4*300,y=Math.floor(j/4)*112
     g.drawImage(document.querySelector('#full'),x,y,150,94);g.drawImage(document.querySelector('#limited'),x+150,y,150,94)
     g.fillStyle='#204541';g.fillText((j/4).toFixed(2)+' s',x+4,y+107)}
    return {ticks:end,marks:[...document.querySelectorAll('#marks button')].map(b=>b.textContent),status:document.querySelector('#clock').textContent,img:c.toDataURL('image/jpeg',.91).split(',')[1]}
   })
   assert.match(results.status,/success/);writeFileSync(new URL(id+'.jpg',dir),Buffer.from(results.img,'base64'))
   delete results.img;writeFileSync(new URL(id+'.json',dir),JSON.stringify(results))
  }
  console.log(n)
 }
})
