import {laboratory} from '../tools/browser.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [site,dir]=process.argv.slice(2)
await laboratory(async page=>{
 await page.unroute('**/*')
 for(const grade of ['L1','L2']){
  const id=site+'-'+grade, evidence=new URL(site+'/'+id+'.json',import.meta.url)
  const r=JSON.parse(readFileSync(evidence))
  let first
  for(const file of ['gallery.html','gallery-review.html']){
   await page.goto(pathToFileURL(resolve(dir,file)).href+'#'+id)
   await page.waitForFunction(()=>Number(document.querySelector('#time').max)>0)
   assert.equal(await page.locator('#note').count(),Number(file.includes('review')))
   const data=await page.evaluate(()=>{
    const range=document.querySelector('#time'),end=Number(range.max),out=document.createElement('canvas')
    out.width=1200;out.height=Math.ceil((end+1)/4)*112
    const ctx=out.getContext('2d');ctx.fillStyle='#f4efe7';ctx.fillRect(0,0,out.width,out.height)
    for(let i=0;i<=end;i++){range.value=i;range.dispatchEvent(new Event('input'));const x=i%4*300,y=Math.floor(i/4)*112
     ctx.drawImage(document.querySelector('#full'),x,y,150,94);ctx.drawImage(document.querySelector('#limited'),x+150,y,150,94)
     ctx.fillStyle='#204541';ctx.fillText((i/4).toFixed(2)+' s',x+4,y+107)}
    return out.toDataURL('image/jpeg',.93).split(',')[1]})
   if(first)assert.equal(data===first,true,id+' timeline mismatch');else first=data
   assert.match(await page.locator('#clock').innerText(),/success/)
   if(file.includes('review')){
    const commands=(await page.locator('#marks button').allTextContents()).slice(0,r.plan.length)
    await page.locator('#mode').selectOption('manual')
    for(const c of commands){await page.locator('#actions').getByRole('button',{name:c.split(' s · ')[1],exact:true}).click()
     await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})}
    assert.match(await page.locator('#clock').innerText(),/success/)
   }
  }
  writeFileSync(new URL(site+'/'+grade+'-timeline.jpg',import.meta.url),Buffer.from(first,'base64'))
  console.log(id,'both timelines and manual replay OK')
 }
})
