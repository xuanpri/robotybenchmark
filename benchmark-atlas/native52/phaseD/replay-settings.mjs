import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {bundle} from '../bundle.mjs'
process.chdir(new URL('..',import.meta.url).pathname)
const code=await bundle(true),queue=Object.keys(JSON.parse(fs.readFileSync('phaseD/controlled/public-equipment.json'))),hashes=JSON.parse(fs.readFileSync('jobs.json')).hashes
await Promise.all(Array.from({length:4},()=>laboratory(async p=>{
 while(queue.length){
 const sid=queue.shift();let count=0
 for(const pool of ['base','cross']){
 const ws=JSON.parse(fs.readFileSync('phaseD/controlled/'+pool+'/'+sid+'.json'))
 for(let j=0;j<5;j++){
  await p.goto('about:blank');await p.addScriptTag({content:code});await p.evaluate(s=>Trial.init(s),sid)
  for(const n of [3,2]){
   const a=Object.entries(ws).filter(([g])=>g[1]==n).flatMap(([g,x])=>x.map(w=>({...w,g})))
   const frames=await p.evaluate(([a,j])=>Trial.series(a,j),[a,j])
   if(n===3)await p.evaluate(([a,j])=>{Trial.probes(a,j)},[a,j])
   for(const x of frames){
    const path='frames/'+sid+'/'+x.g+'/'+x.i+'/'+j+'.png'
    const sha=b=>createHash('sha256').update(b).digest('hex')
    if(sha(Buffer.from(x.png,'base64'))!==(pool==='base'?hashes[path]:sha(fs.readFileSync('phaseA/d26/'+path)))||!x.pose||!x.restore||!x.staticOK)throw Error(path)
    count++
   }
  }
 }
 }
 console.log(sid,count)
 }
})))
