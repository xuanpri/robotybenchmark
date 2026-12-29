import {createRequire} from 'node:module'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const dep=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
const b=await dep('playwright').chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1460,height:960}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const url=f=>new URL(f,import.meta.url).href
 await p.goto(url('gallery.html'))
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:'gallery-preview.png'})
 const set=(id,val)=>p.selectOption('#'+id,String(val))
 await p.locator('#time').evaluate(e=>{e.value=5;e.dispatchEvent(new Event('input'))})
 assert.equal(await p.locator('#clock').textContent(),'5.00 s')
 await p.locator('#windows button').first().click()
 assert.equal(await p.locator('#mode').inputValue(),'manual')
 await p.fill('#note','测试');await p.click('#save');assert.equal(await p.locator('#notes button').count(),1)
 await p.click('#play');await p.waitForTimeout(600);await p.evaluate(()=>paused())
 assert.ok(await p.evaluate(()=>t>5))
 await set('mode','oracle');await set('n',2);await set('p',1);await set('q',8)
 await p.locator('#points button').last().click()
 assert.equal(await p.locator('#phase').textContent(),'安全送达')
 if(!process.argv.includes('preview')){
 const selected=JSON.parse(fs.readFileSync('top3.json'))
 for(const g of selected){
 await p.goto(url('gallery.html#'+g+'-0'));await p.reload()
 await set('mode','limited')
 for(const t of [3,5]){
 await p.evaluate(t=>seek(t),t)
 for(const [view,id] of [['full','f'],['limited','l']]){
 const src='frames/'+view+'/'+g.slice(2)+'/0/'+t+'.png'
 const diff=await p.evaluate(async ([id,src])=>{
 const img=new Image();img.src=src;await img.decode()
 const c=document.createElement('canvas');c.width=832;c.height=520;const ctx=c.getContext('2d')
 ctx.drawImage(img,0,0)
 const a=ctx.getImageData(0,0,832,520).data,b=document.getElementById(id).getContext('2d').getImageData(0,0,832,520).data
 return a.reduce((s,x,i)=>s+Number(x!==b[i]),0)
 },[id,'data:image/png;base64,'+fs.readFileSync(src).toString('base64')])
 console.log(src,diff);assert.equal(diff,0)
 }
 }
 }
 await p.goto(url('review.html'))
 assert.equal(await p.locator('#all tbody tr').count(),24)
 for(const i of [0,1,2,3,23]){
  await p.locator('#all button').nth(i).click();await set('q',8)
  for(const t of [3,4]){
   await p.locator('#frames button').nth(t).click()
   await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
   assert.equal(await p.locator('#images img').count(),i<3?2:1)
  }
 }
 }
 assert.deepEqual(errors,[])
 console.log('OK')
}finally{await b.close()}
