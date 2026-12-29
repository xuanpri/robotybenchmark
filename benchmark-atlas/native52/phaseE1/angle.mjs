import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseE1/lens.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=(await bundle(true))
await laboratory(async page=>{
 for(const [k,eye] of [[-1.32,1.72,-2.99,-1.32,1.55,-.2,61],[-1.32,1.55,2.59,-1.32,1.55,-.2,61],[-1.32,1.96,-2.99,-1.32,1.55,-.2,61],[-1.32,1.88,-2.18,-1.32,1.55,-.2,74]].entries()){
  const w=JSON.parse(fs.readFileSync('worlds/50.json')).N3D1P0[0]
  await page.goto('about:blank');await page.addScriptTag({content:code})
  const r=await page.evaluate(([eye,w])=>{Trial.init('50');Trial.candidate(w,0,eye);return Trial.capture([w],0,true)[0]},[eye,w])
  console.log(k,r.seen)
  fs.writeFileSync('phaseE1/angle'+k+'.png',Buffer.from(r.png,'base64'))
 }
})
