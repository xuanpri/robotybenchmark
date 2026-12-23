import {root,laboratory} from '../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL(root+'gallery-panorama-review.html').href
await laboratory(async(page,browser)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.unroute('**/*')
 await page.addInitScript(()=>{window.showSaveFilePicker=undefined})
 await page.goto(url)
 await page.waitForSelector('#marks button')
 const keys=await page.locator('#level option').evaluateAll(xs=>xs.map(x=>x.value))
 if(keys.length!==20)throw Error('Expected 20 levels')
 const shots=[]
 for(const key of keys){
  await page.selectOption('#level',key)
  await page.locator('#marks button').filter({hasText:'提交'}).click()
  shots.push({key,image:await page.locator('#full').evaluate(c=>c.toDataURL())})
 }
 const sheet=await page.evaluate(async shots=>{
  const c=document.createElement('canvas');c.width=5*256;c.height=4*182
  const ctx=c.getContext('2d');ctx.fillStyle='#183d37';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='white';ctx.font='15px sans-serif'
  for(const [i,s] of shots.entries()){
   const img=new Image();img.src=s.image;await img.decode()
   const x=(i%5)*256,y=Math.floor(i/5)*182;ctx.drawImage(img,x,y,256,160);ctx.fillText(s.key,x+5,y+176)
  }
  return c.toDataURL('image/jpeg',.92)
 },shots)
 writeFileSync(root+'panorama-review/decision-frames.jpg',Buffer.from(sheet.split(',')[1],'base64'))
 await page.goto(url+'#train-2@6');await page.reload()
 if(!(await page.textContent('#clock')).startsWith('6.00'))throw Error('Review deep link lost the requested time')
 await page.locator('.pair').screenshot({path:root+'panorama-review/train-2-6s.png'})
 await page.locator('#prev').click()
 await page.locator('#marks button').filter({hasText:'初始'}).click()
 await page.locator('#next').click()
 await page.fill('#note','检查站台遮挡');await page.click('#save')
 await page.reload();await page.waitForSelector('#list button')
 await page.click('#list button')
 if(!(await page.textContent('#clock')).startsWith('0.25'))throw Error('Lost comment time')
 const download=page.waitForEvent('download');await page.click('#export')
 const data=JSON.parse(readFileSync(await (await download).path(),'utf8'))
 if(data.annotations[0].level!=='train-2'||data.annotations[0].comment!=='检查站台遮挡'||errors.length)throw Error('Review round trip failed '+errors.join())
 console.log(browser,keys.length,'levels; timestamp, persistence and JSON export passed')
})
