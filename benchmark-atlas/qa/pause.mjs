import {laboratory,root} from '../tools/browser.mjs'
import {config,items,dir,version,read} from './config.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const doc=readFileSync(new URL('前提条件.md',dir),'utf8'),protocol=JSON.parse(doc.split('```json\n').at(-1).split('\n```')[0])
if(protocol.clock!=='accepted_actions_only'||protocol.minVisibleSamples<config.review.samples)throw Error('protocol')
const bundle=readFileSync(root+'collection/app.bundle','utf8')
const js=bundle.slice(0,bundle.indexOf('  function button(name, fn)',bundle.indexOf('  function load(it, seed, manual)')))+
 'return id=>{item=inventory_default.find(x=>x.id===id);return load(item,0,true)};})();'
const tasks=[...items],out={}
await Promise.all(Array.from({length:3},()=>laboratory(async page=>{
 await page.setContent('<canvas id="full" width="512" height="320"></canvas><canvas id="limited" width="512" height="320"></canvas>')
 await page.addScriptTag({content:js})
 while(tasks.length){
  const {id}=tasks.shift(),{log}=read('worlds/'+id+'.json').worlds[0]
  out[id]=await page.evaluate(async({id,log,ms})=>{
   const r=Atlas(id)
   try{
    const j=log.findIndex(row=>row[4].length>1)
    for(const row of log.slice(0,j))r.step(row[1])
    async function snap(){
     const pair=r.draw(r.end())||['full','limited'].map(x=>document.getElementById(x))
     const pixels=await Promise.all(pair.map(async c=>{
      const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
     }))
     return JSON.stringify({t:r.end(),legal:r.actions(),outcome:r.outcome(),history:r.commands(),pixels})
    }
    const before=await snap(),start=performance.now()
    await new Promise(ok=>setTimeout(ok,ms))
    const elapsed=performance.now()-start,after=await snap(),t=r.end()
    r.step(log[j][1])
    return {before:JSON.parse(before),after:JSON.parse(after),elapsed,action:log[j][1],next:r.end(),pass:before===after&&t===log[j][0]&&r.end()===log[j][2]}
   }finally{r.dispose()}
  },{id,log,ms:protocol.wallProbeMs})
  console.log(id,out[id].pass)
 }
})))
writeFileSync(new URL('pause.json',dir),JSON.stringify({version,protocol,protocolHash:createHash('sha256').update(doc).digest('hex'),bundleHash:createHash('sha256').update(bundle).digest('hex'),results:out},null,1))
