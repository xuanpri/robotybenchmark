import {bundle} from './bundle.mjs'
import {laboratory} from '../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const js=await bundle(true),read=p=>JSON.parse(fs.readFileSync(p))
const versions=read('phaseA/release.json')
const hashes=read('jobs.json').hashes, {createHash}=await import('node:crypto')
const ids=(process.argv.length>2?process.argv.slice(2):Array.from({length:52},(_,i)=>i+1)).map(i=>String(i).padStart(2,'0'))
await Promise.all(Array.from({length:Math.min(ids.length,8)},()=>laboratory(async page=>{
 while(ids.length){
 const id=ids.shift(),ws=read('worlds/'+id+'.json'),rows=[],out='evidence/'+id+'.json'
 try{
 await page.reload();await page.addScriptTag({content:js});await page.evaluate(id=>Trial.init(id),id)
 for(const j of [0,1,2,3,4])for(const n of [3,2]){
 // Revised scenes were captured in a fresh page at each time, with a depth pass between counts.
 if(versions[id]!=='before'&&j>0&&n===3){await page.reload();await page.addScriptTag({content:js});await page.evaluate(id=>Trial.init(id),id)}
 const jobs=Object.entries(ws).filter(([g])=>g[1]==n).flatMap(([g,a])=>a.map(w=>({...w,g})))
 const result=await page.evaluate(([jobs,j])=>Trial.series(jobs,j),[jobs,j])
 if(versions[id]!=='before'&&n===3)await page.evaluate(([jobs,j])=>{Trial.probes(jobs,j)},[jobs,j])
 for(const row of result){
 const dir='frames/'+id+'/'+row.g+'/'+row.i;
 if(createHash('sha256').update(Buffer.from(row.png,'base64')).digest('hex')!==hashes[dir+'/'+j+'.png']){console.log('FAIL',dir,j);process.exitCode=1}delete row.png;rows.push(row)
 }
 }
 console.log(id,rows.length,rows.filter(x=>!x.restore).length)
 }catch(e){console.error(id,e.stack.slice(0,490));process.exitCode=1}
 }
})))
