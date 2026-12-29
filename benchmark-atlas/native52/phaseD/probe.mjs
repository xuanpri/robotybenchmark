import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=(await bundle(true)).replace('/*___*/','')
await laboratory(async page=>{
 for(const id of '04 06 07 10 11 13 18 19 31 32 35 46 52'.split(' ')){
 const w=JSON.parse(fs.readFileSync('worlds/'+id+'.json')).N3D1P0[0]
 await page.goto('about:blank');await page.addScriptTag({content:code});await page.evaluate(id=>Trial.init(id),id)
 console.log(id,JSON.stringify(await page.evaluate(w=>[0,3,4].map(j=>Trial.lens(w,j)),w)))
 }
})
