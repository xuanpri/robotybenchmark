import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=(await bundle(true)).replace('/*___*/','')
await laboratory(async page=>{
 const seen=[]
 for(const [key,src] of [['revised','worlds'],['contrast','phaseD/worlds']]){
 const ws=JSON.parse(fs.readFileSync(src+'/35.json'))
 const data=JSON.parse(fs.readFileSync('phaseD/attempt3/'+key+'/35.json')).filter(x=>x.j<4)
 for (const x of data.sort((a,b)=>Math.min(...a.seen)-Math.min(...b.seen)).slice(0,15))seen.push([ws[x.g][x.i],x.j])
 }
 await page.goto('about:blank');await page.addScriptTag({content:code});await page.evaluate(()=>Trial.init('35'))
 for(const eye of [[2.55,4.2,-.8],[2.55,4.2,-1.45],[2.55,4.6,.1],[2.55,5.2,-.65],[2.55,5.4,1.55],[2.55,6.3,1.55],[2.55,6.3,.15]]){
 const a=[...eye,-1.88,.3,-1.87,36]
 const z=await page.evaluate(([seen,a])=>seen.map(([w,j])=>Math.min(...Trial.candidate(w,j,a))),[seen,a])
 console.log(eye,Math.min(...z))
 }
})
