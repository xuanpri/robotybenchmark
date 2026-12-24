import {bundle,laboratory} from '../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../style-review/bottle-views.js','Study')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 const results=[]
 for(const [eye,fov] of [[[1.5,8,-4],47],[[-1.5,8,-4],47],[[0,9,-2],47],[[.3,9.4,1.7],48],[[2.7,8.9,-3.5],47],[[-.6,5.1,-6.9],43],[[.5,4.4,-6.1],46]]){
  const scores=await page.evaluate(([eye,fov])=>Study.score(eye,fov),[eye,fov])
  results.push({eye,fov,scores});console.log(eye,scores.map(s=>s.min))
  writeFileSync(new URL('35/camera-trials.json',import.meta.url),JSON.stringify(results,null,2))
  if(scores.every(s=>s.min>=20&&s.boundary===0&&s.onset!==null))break
 }
})
