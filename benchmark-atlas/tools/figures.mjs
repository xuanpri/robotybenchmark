import {bundle,laboratory,root} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const code=await bundle('figures.js','Art')
await laboratory(async page=>{
 await page.addScriptTag({content:code})
 for(const item of JSON.parse(readFileSync(root+'evidence/levels.json'))){
  const file=root+'evidence/levels/'+item.id+'-'+item.level+'/figure.png'
  const result=await page.evaluate(({id,level,seed})=>Art.plateArt(id,level,seed),item)
  writeFileSync(file,Buffer.from(result.split(',')[1],'base64'))
 }
 for(const id of ['gate','patrol']){
  const result=await page.evaluate(id=>Art.legacyPlate(id),id)
  writeFileSync(root+'evidence/calibration/'+id+'-cover.png',Buffer.from(result.split(',')[1],'base64'))
 }
})
