import {laboratory,bundle} from '../../../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../trials/oven/gold3/visual.js','Visual')
await laboratory(async page=>{
 const data={}
 for(const pair of [[1,0],[1,1],[2,0],[2,2]]){
  await page.reload();await page.addScriptTag({content:js})
  data[pair]=await page.evaluate(p=>Visual.check(...p),pair)
  console.log(pair,data[pair].map(r=>r.limited))
 }
 writeFileSync('visual.json',JSON.stringify(data,null,2))
})
