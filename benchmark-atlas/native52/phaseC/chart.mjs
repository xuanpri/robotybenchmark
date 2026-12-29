import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('root+"native52/phaseA/probe.js"','root+"native52/phaseC/calibrate.js"')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=await bundle(true)
const ids=process.argv.length>2?process.argv.slice(2):Array.from({length:52},(_,i)=>i+1)
await Promise.all(Array.from({length:6},()=>laboratory(async p=>{
 while(ids.length){
  const id=String(ids.shift()).padStart(2,'0')
  for(const n of [2,3]){
   const folder=(process.env.CHART_ROOT||'phaseC/charts')+'/'+id+n
   if(fs.existsSync(folder+'/index.json'))continue
   fs.mkdirSync(folder,{recursive:true})
   await p.goto('about:blank');await p.addScriptTag({content:code})
   const slots=await p.evaluate(([id,n])=>{Trial.init(id);return Trial.chart(n)},[id,n])
   for(let k=0;k<slots.length;k++){
    const count=slots[k][4]+1
    for(let j=0;j<count;j+=24){
     const pics=await p.evaluate(([k,j,end])=>shot(k,j,end),[k,j,Math.min(j+24,count)])
     pics.forEach((x,l)=>fs.writeFileSync(folder+'/'+k+'-'+(j+l)+'.png',Buffer.from(x,'base64')))
    }
   }
   fs.writeFileSync(folder+'/index.json',JSON.stringify(slots));console.log(id,n,new Date())
  }
 }
})))
