import {laboratory,bundle} from '../../tools/browser.mjs'
const js=await bundle('../batches/places-v5/ray-debug.js','Ray')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const [id,qs] of Object.entries(JSON.parse(process.argv[2])))console.log(id,JSON.stringify(await page.evaluate(([id,qs])=>Ray.trace(id,qs),[id,qs])))
})
