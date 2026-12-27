import {createRequire} from 'node:module'
import {strict as assert} from 'node:assert'
const dep=createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))
const b=await dep('playwright').chromium.launch()
try{
const p=await b.newPage()
const errors=[]
p.on('pageerror',e=>(console.log(String(e)),errors.push(String(e))))
await p.goto(new URL('review.html',import.meta.url).href)
assert.equal(await p.locator('#all tbody tr').count(),24)
for(const i of [0,1,2,3,23]){
 await p.locator('#all button').nth(i).click()
 await p.selectOption('#q','8')
 for(const t of [3,4]){
 await p.locator('#frames button').nth(t).click()
 await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 assert.equal(await p.locator('img').count(),i<3?2:1)
 }
}
assert.deepEqual(errors,[])
console.log('review OK')
}finally{await b.close()}
