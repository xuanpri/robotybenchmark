import {bundle} from '../bundle.mjs'
import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const code=await bundle(true)
await laboratory(async p=>{
 for(const id of process.argv.slice(2)){
 const w=JSON.parse(fs.readFileSync('worlds/'+id+'.json')).N3D1P0[0]
 await p.goto('about:blank');await p.addScriptTag({content:code})
 const row=await p.evaluate(([id,w])=>{Trial.init(id);return Trial.series([w],0)[0]},[id,w])
 fs.writeFileSync('revision24/'+id+'.png',Buffer.from(row.png,'base64'));console.log(id,row.restore,row.pose)
 }
})
