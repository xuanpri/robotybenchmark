import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1200,height:1000}})
 p.on('pageerror',console.error)
 await p.goto(new URL('preview.html',import.meta.url).href)
 for(const [i,cut] of [4.6,5.5,6].entries()){
  if(i)await p.locator('#tabs button').nth(i).click()
  await p.waitForSelector('#busy',{state:'hidden'})
  let first
  for(const [j,time] of [0,cut,cut].entries()){
   let r=await p.evaluate(([time,w])=>inspectScene(time,w),[time,j===2]);console.log(i,j,JSON.stringify(r))
   if(j===0){
    first=r
    assert.equal(r.hit,['Object675_paintmat_0','Gate_Global_Metal_0','Cargo'][i])
   }
   if(j===1){
    assert.ok(r.ndc.every(v=>Math.abs(v)<1))
    assert.ok(r.distance<r.range*.8)
    assert.equal(r.hit,['Object649_normal_0','Column · cover','Bulkhead'][i])
    assert.notDeepEqual(first.target,r.target)
    assert.equal(r.answer,i!==2)
   }
   if(j===2){
    assert.ok(r.ndc.every(v=>Math.abs(v)<1))
    assert.equal(await p.locator('#seek').inputValue(),String(cut))
    assert.ok(await p.locator('#marker').isVisible())
   }
   await p.locator('article').screenshot({path:'/tmp/check'+i+j+'.jpg',quality:85})
  }
  const [before,at]=await p.evaluate(t=>[inspectScene(t-.5,false),inspectScene(t,false)],cut)
  assert.ok(before.distance < before.range*.8)
  assert.ok(before.ndc.every(v=>Math.abs(v)<1))
  assert.notDeepEqual(before.target,at.target)
  await p.click('#views button:last-child')
  await p.click('#views button:first-child')
  assert.equal(await p.locator('#seek').inputValue(),String(cut))
  await p.click('#reveal')
  assert.ok((await p.innerText('#status')).startsWith(i===2?'否':'是'))
  await p.click('#reset')
  assert.equal(await p.locator('#seek').inputValue(),'0')
 }
}finally{await b.close()}
