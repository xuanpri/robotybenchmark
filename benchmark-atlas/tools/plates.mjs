import {bundle,laboratory,root} from './browser.mjs'
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'
const ids=process.argv.slice(2),code=await bundle('capture.js','Atlas')
await laboratory(async(page)=>{
 await page.addScriptTag({content:code})
 for(const id of ids){
   const out=root+'evidence/levels/'+id+'-1/';mkdirSync(out,{recursive:true})
   const result=await page.evaluate(id=>{const s=Atlas.cameraSession(id,1,0)
     const img=s.img(3,'full','image/png');s.close();return img.split(',')[1]},id)
   writeFileSync(out+'cover.png',Buffer.from(result,'base64'));console.log(id)
 }
})
