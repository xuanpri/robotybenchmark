import {laboratory} from '../tools/browser.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
await laboratory(async page=>{
 await page.unroute('**/*');const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.goto(new URL('../001_gallery.html',import.meta.url).href)
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/tmp/001-gallery.png',fullPage:true})
 await page.locator('#keys button').nth(4).click()
 await page.screenshot({path:'preview.png',fullPage:true})
 await page.selectOption('#round',{index:2})
 await page.locator('#h button').nth(2).click()
 await page.locator('#archive summary').click()
 await page.waitForFunction(()=>document.querySelectorAll('#old canvas').length===16)
 await page.locator('#archive summary').click()
 await page.locator('#note').fill('test');await page.click('#add')
 assert.equal(await page.locator('#comments button').count(),1)
 await page.click('#zoom');await page.click('#play');await page.waitForTimeout(550);await page.click('#play')
 assert(+(await page.locator('#time').inputValue())>0)
 await page.click('#zoom')
 for(const n of [0,1])for(const d of [0,1]){
  await page.locator('#n button').nth(n).click()
  await page.locator('#d button').nth(d).click()
  await page.locator('#keys button').nth(3).click()
  assert.equal(await page.locator('#time').inputValue(),'3')
 }
 if(process.env.UI_ONLY){assert.deepEqual(errors,[]);return}
 const results=await page.evaluate(()=>{
  const {trial,draw}=OvenReview
  const rows=[],surface=document.createElement('canvas')
  surface.width=512;surface.height=320
  const ctx=surface.getContext('2d',{willReadFrequently:true})
  function pixels(j,t,p,k){ctx.drawImage(draw(j,t,p,false,512,k),0,0);return ctx.getImageData(0,0,512,320).data}
  for(const n of [2,3])for(const d of [0,1])for(let i=0;i<9;i++){
   const j=trial(n,d,i)
   if(j.gold<=3||j.pans.length!==n||j.pans.filter(b=>b.gold===j.gold).length!==1)throw Error('bad design')
   for(const p of [0,1])for(const t of (i===0?[0,1,2,3,j.gold,j.end]:[3])){
    const a=pixels(j,t,p,-1),masks=[]
    for(let k=0;k<n;k++){
     const b=pixels(j,t,p,k)
     let count=0,left=512,right=0,top=320,bottom=0
     for(let z=0;z<b.length;z+=4)if(Math.max(Math.abs(a[z]-b[z]),Math.abs(a[z+1]-b[z+1]),Math.abs(a[z+2]-b[z+2]))>10){
      count++;const x=z/4%512,y=Math.floor(z/2048);left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
     }
     if(count<256||left<=0||top<=0||right>=511||bottom>=319)throw Error('visibility')
     masks.push({count,left,right,top,bottom})
    }
    rows.push({n,d,i,p,t,masks})
   }
  }
  return rows
 })
 writeFileSync('checks.json',JSON.stringify(results))
 console.log(results.length,Math.min(...results.flatMap(r=>r.masks.map(m=>m.count))))
 assert.deepEqual(errors,[])
})
