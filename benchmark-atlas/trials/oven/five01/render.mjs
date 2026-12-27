import {laboratory,bundle} from '../../../tools/browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {generate,at} from './tasks.mjs'
import assert from 'node:assert/strict'
const jobs=generate(),js=await bundle('../trials/oven/five01/scene.js','Five')
writeFileSync('design.json',JSON.stringify(jobs,null,1))
await laboratory(async p=>{
 await p.addScriptTag({content:js})
 const sample=jobs[0]
 for(const w of [1600,512]){
  await p.evaluate(w=>{window.draw=Five.create(w)},w)
  for(const job of w===1600?[sample]:jobs){
   const dir=w===1600?'hd':'frames/'+job.chain+'-'+job.round
   mkdirSync(dir,{recursive:true})
   for(const [name,t] of Object.entries({0:0,1:1,2:2,3:3,gold:job.gold,late:job.gold+4})){
    const {image,masks}=await p.evaluate(([a,check])=>window.draw(a,check),[at(job,t),job===sample&&w===512])
    writeFileSync(dir+'/'+name+'.png',Buffer.from(image,'base64'))
    masks.forEach((s,i)=>{assert(s!==image);writeFileSync(dir+'/mask-'+name+'-'+i+'.png',Buffer.from(s,'base64'))})
   }
   console.log(w,dir,job.gold,job.answer)
  }
 }
})
