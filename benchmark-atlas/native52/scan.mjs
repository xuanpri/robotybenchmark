import {bundle} from './bundle.mjs'
import {laboratory} from '../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const js=await bundle()
const ids=Array.from({length:52},(_,i)=>String(i+1).padStart(2,'0'))
await Promise.all(Array.from({length:6},()=>laboratory(async page=>{
 while(ids.length){
 const id=ids.shift(),path='baseline/'+id
 fs.mkdirSync(path,{recursive:true})
 try{
 await page.reload();await page.addScriptTag({content:js})
 const meta=await page.evaluate(id=>Trial.init(id),id)
 const frames=await page.evaluate(()=>Trial.baseline())
 for(const [j,f] of frames.entries())for(const eye of ['full','limited']){fs.writeFileSync(path+'/'+eye+j+'.png',Buffer.from(f[eye],'base64'));delete f[eye]}
 fs.writeFileSync(path+'/meta.json',JSON.stringify({...meta,frames}))
 console.log(id,meta.kind,meta.targets.length)
 }catch(e){console.error(id,e.message.slice(0,400));process.exitCode=1}
 }
})))
