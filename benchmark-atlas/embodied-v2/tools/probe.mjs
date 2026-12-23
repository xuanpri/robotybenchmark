import {laboratory,bundle,root} from '../../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../embodied-v2/playback.js','Atlas')
await laboratory(async page=>{
 await page.addScriptTag({content:js});const levels=await page.evaluate(()=>Atlas.catalog.flatMap(x=>[1,2].map(l=>[x.id,l])))
 for(const [id,l] of levels){
 const data=await page.evaluate(([id,l])=>{const s=Atlas.session(id,l),p=s.phases()
 try{return [0,p.hidden,p.commit].map(t=>{s.s.sync(s.e.sample(t));return [t,s.s.evidence('full'),s.s.evidence('limited')]})}finally{s.s.dispose()}},[id,l])
 console.log(id,l,JSON.stringify(data))
 }
})
