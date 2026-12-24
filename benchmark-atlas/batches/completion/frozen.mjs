import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const old=JSON.parse(readFileSync(new URL('prior-inventory.json',import.meta.url)))
const hashes=[]
await laboratory(async page=>{
 await page.unroute('**/*');await page.goto(pathToFileURL(process.argv[2]).href)
 for(const {id} of old){
  await page.locator('a[href="#'+id+'"]').click();await page.waitForFunction(id=>document.querySelector('#title').textContent.startsWith(id),id)
  const marks=await page.locator('#marks button').allTextContents()
  const frames=[]
  for(const f of [0,.5,1]){
   await page.locator('#time').evaluate((e,f)=>{e.value=Math.floor(e.max*f);e.dispatchEvent(new Event('input'))},f)
   const hash=createHash('sha256')
   const images=await page.locator('canvas').evaluateAll(c=>c.map(i=>i.toDataURL('image/png').split(',')[1]))
   for(const data of images)hash.update(Buffer.from(data,'base64'))
   frames.push(hash.digest('hex'))
  }
  hashes.push({id,marks,frames});await page.locator('a[href="#"]').click()
 }
})
const path=new URL('checks/frozen-replays.json',import.meta.url)
if(process.argv[3]==='--record')writeFileSync(path,JSON.stringify(hashes))
else {assert.deepEqual(hashes,JSON.parse(readFileSync(path)));console.log('All 52 original timelines and 312 rendered views matched.')}
