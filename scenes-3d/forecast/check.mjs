import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const rows=[]
try{
 const p=await b.newPage({viewport:{width:1440,height:940}})
 p.on('pageerror',console.error);p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
 await p.goto(new URL('./preview.html#verify',import.meta.url).href)
 p.setDefaultTimeout(20000)
 for(let n=0;n<3;n++){
  if(n)await p.locator('#tabs button').nth(n).click()
  await p.waitForSelector('#busy',{state:'hidden'})
  for(let v=0;v<3;v++){
   await p.selectOption('#variant',{index:v})
   await p.waitForSelector('#busy',{state:'hidden'})
   const a=await p.evaluate(()=>audit())
   console.log(n,v,JSON.stringify(a))
   for(const [hit,ratio,ndc] of a.points){
    assert.ok(ndc.every(x=>Math.abs(x)<1))
    assert.ok(ratio>0 && ratio<.8)
    assert.equal(hit,['Object649_normal_0','Column · cover','Bulkhead'][n])
   }
   rows.push({scene:n,variant:v,random:a.chance,stationary:a.base,probes:a.points})
   if(!v)await p.screenshot({path:'/tmp/fc'+n+'.jpg'})
   assert.ok(Math.abs(a.perfect-100)<1e-6)
   assert.ok(await p.isDisabled('#view'))
   await p.locator('#seek').press('End')
   const r=await p.locator('#map').boundingBox()
   for(const [x,y] of a.coords)await p.mouse.click(r.x+x/800*r.width,r.y+y/600*r.height)
   await p.click('#submit')
   const score=parseFloat(await p.innerText('#score'));console.log('score',score);assert.ok(score>95)
   if(!v)await p.screenshot({path:'/tmp/fr'+n+'.jpg'})
   await p.click('#view')
   if(!v)await p.screenshot({path:'/tmp/fhidden'+n+'.jpg'})
  }
 }
 fs.writeFileSync(new URL('validation.json',import.meta.url),JSON.stringify(rows,null,2))
}finally{await b.close()}
