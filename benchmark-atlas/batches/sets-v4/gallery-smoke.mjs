import {laboratory} from '../../tools/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=new URL('preview/',import.meta.url)
mkdirSync(out,{recursive:true})
await laboratory(async page=>{
 await page.unroute('**/*')
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('review.html',import.meta.url).href)
 const tasks=await page.locator('#task option').evaluateAll(os=>os.map(o=>o.value).filter(v=>/^\d+$/.test(v)))
 const log=[],plates=[]
 for(const task of tasks)for(const level of ['L1','L2']){
  await page.selectOption('#task',task);await page.selectOption('#level',level);await page.selectOption('#mode','oracle')
  const id=task+'-'+level
  const actions=await page.locator('#markers button').allTextContents()
  const ticks=await page.locator('#time').evaluate(t=>+t.max)
  if(level==='L1'){
   const t=({'04':7,'07':4.25,'08':0,'09':0,'10':4.25,'12':5.75,'14':3.75,'17':4.25,'18':3,'20':5.5,'30':4.25,'32':0,'35':2.5,'39':4.25,'46':5,'52':6.5})[task]
   await page.locator('#time').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},Math.min(t*4,ticks))
   const jpg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1024;c.height=320;const ctx=c.getContext('2d');ctx.drawImage(document.querySelector('#full'),0,0);ctx.drawImage(document.querySelector('#limited'),512,0);return c.toDataURL('image/jpeg',.90).split(',')[1]})
   writeFileSync(new URL(id+'.jpg',out),Buffer.from(jpg,'base64'))
   const title=id+'  |  Full / Limited'
   plates.push({title,seconds:Math.min(t,ticks/4),jpg})
  }
  await page.selectOption('#mode','manual')
  for(const caption of actions.slice(0,-1)){
   const name=caption.split(' s · ')[1]
   await page.getByRole('button',{name,exact:true}).click()
   await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
  }
  assert.match(await page.locator('#clock').innerText(),/success/,id)
  log.push({id,seed:0,ticks,actions:actions.slice(0,-1)})
 }
 assert.deepEqual(errors,[]);writeFileSync(new URL('manual-smoke.json',out),JSON.stringify(log,null,2))
 const sheet=await page.evaluate(async rows=>{
  const c=document.createElement('canvas');c.width=1536;c.height=rows.length/2*274
  const g=c.getContext('2d');g.fillStyle='#f4f4ef';g.fillRect(0,0,c.width,c.height)
  g.fillStyle='#173a31';g.font='18px AtlasHan, sans-serif'
  for(const [i,{title,seconds,jpg}] of rows.entries()){
   const img=new Image();img.src='data:image/jpeg;base64,'+jpg;await img.decode()
   const x=i%2*768,y=Math.floor(i/2)*274;g.fillText(title+' · '+seconds.toFixed(2)+' s',x+8,y+23)
   g.drawImage(img,x,y+32,768,240)
  }
  return c.toDataURL('image/jpeg',.92).split(',')[1]
 },plates)
 writeFileSync(new URL('contact.jpg',out),Buffer.from(sheet,'base64'))
 console.log('Manual replay verified for '+log.length+' levels.')
})
