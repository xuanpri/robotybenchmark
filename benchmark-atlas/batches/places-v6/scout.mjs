import {laboratory,bundle} from '../../tools/browser.mjs'
const js=await bundle('../batches/places-v6/scout.js','Rig')
const eyes=[[-2.3,7.1,4.6],[.6,8.2,4.4],[6.9,2.9,-3.2],[.4,9.6,-1.8],[-1,6,5.8],[3,6,-6],[.5,4.4,-6.1],[-6.5,3.5,2],[6.8,4.5,2.1],[1,8.5,3.7]]
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const id of process.argv.slice(2))for(const eye of eyes){
  const result=await page.evaluate(([id,eye])=>Rig.scout(id,eye),[id,eye])
  console.log(id,eye.join(','),result);if(result>=32)break
 }
})
