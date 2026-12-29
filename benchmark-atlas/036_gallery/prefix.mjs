import fs from 'node:fs'
import {bundle,laboratory} from '../tools/browser.mjs'
const js=await bundle('../036_gallery/scene.js','Room')
const jobs=JSON.parse(fs.readFileSync('design.json'))
const queue=Object.entries(jobs).filter(([k])=>k.endsWith('0')).flatMap(([k,a])=>a.map(j=>[k,j]))
async function worker(p){
 await p.addScriptTag({content:js});await p.evaluate(()=>window.draw=Room.studio())
 while(queue.length){
 const [key,j]=queue.shift()
 for(const t of [0,1,2,3,5]){
 const png=await p.evaluate(([j,t])=>draw({...j,p:1,winner:3-j.winner,gold:j.gold===7?15:7},t,false).toDataURL().split(',')[1],[j,t])
 const path='frames/full/'+key.slice(0,4)+'/'+j.index+'/'+t+'.png'
 if(!fs.readFileSync(path).equals(Buffer.from(png,'base64')))throw Error('prefix mismatch '+path)
 }
 console.log(key,j.index,'OK')
 }
}
await Promise.all([laboratory(worker),laboratory(worker)])
