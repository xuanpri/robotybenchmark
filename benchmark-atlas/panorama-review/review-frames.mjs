import {root,laboratory} from '../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const [html,dir]=process.argv.slice(2)
const notes=JSON.parse(readFileSync(root+'panorama-review/review-8da08015c3ad.json')).annotations
mkdirSync(dir,{recursive:true})
await laboratory(async page=>{
 await page.setContent(readFileSync(html,'utf8'))
 for(const r of notes){
  await page.selectOption('#level',r.level)
  const image=await page.evaluate(frame=>{
   const s=document.querySelector('#slider');s.value=frame;s.dispatchEvent(new Event('input'))
   return document.querySelector('#full').toDataURL('image/png')
  },r.frame)
  writeFileSync(dir+'/'+r.level+'-'+r.frame+'.png',Buffer.from(image.split(',')[1],'base64'))
 }
})
