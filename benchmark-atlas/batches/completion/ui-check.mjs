import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [folder,...ids]=process.argv.slice(2)
await laboratory(async page=>{
 await page.unroute('**/*');const errors=[];page.on('pageerror',err=>errors.push(err.message))
 for(const file of ['gallery.html','gallery-review.html']){
  await page.goto(pathToFileURL(join(folder,file)).href)
  assert.equal(await page.locator('#note').count(),Number(file.includes('review')))
  for(const id of ids){
   const r=JSON.parse(readFileSync(new URL('checks/'+id+'.json',import.meta.url)))
   await page.locator('a[href="#'+id+'"]').click()
   await page.waitForFunction(id=>document.getElementById('title').textContent.startsWith(id),id)
   const time=page.locator('#time')
   assert.equal(Number(await time.getAttribute('max')),r.plan.at(-1).end*4,id+' duration mismatch')
   const samples=[['initial',0],['history',4],['hidden',r.onset],['decision',r.tick-1],...r.later.map(step=>['step-'+step.k,step.k]),['delivery',r.plan.at(-1).end*4]]
   for(const [name,n] of samples){
    await time.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},n)
    // Compare the actual offline UI canvases with the archived optical test frame.
    const data=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1024;c.height=320;const g=c.getContext('2d');g.drawImage(document.querySelector('#full'),0,0);g.drawImage(document.querySelector('#limited'),512,0);return c.toDataURL('image/webp',.92).split(',')[1]})
    const expected=readFileSync(new URL('frames/'+id+'/'+name+'.webp',import.meta.url))
    const actual=Buffer.from(data,'base64')
    if(!actual.equals(expected)){
     writeFileSync(join('/tmp','atlas-divergence-'+id+'-'+name+'.webp'),actual)
     assert.fail(file+' '+id+' '+name+' frame divergence')
    }
   }
   await time.evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
   assert.match(await page.locator('#clock').innerText(),/success/)
   if(file==='gallery-review.html'){
    const buttons=await page.locator('#marks button').allTextContents()
    await page.locator('#mode').selectOption('manual')
    for(const name of buttons.slice(0,r.plan.length)){
     await page.locator('#actions').getByRole('button',{name:name.split(' s · ')[1],exact:true}).click()
     await time.evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
    }
    assert.match(await page.locator('#clock').innerText(),/success/)
   }
   await page.locator('a[href="#"]').click()
  }
 }
 assert.deepEqual(errors,[]);console.log(ids.length+' levels: both offline pages matched archived Full/Limited frames; manual playback succeeded.')
})
