import fs from 'node:fs'
import {bundle,laboratory} from '../tools/browser.mjs'
const js=await bundle('../036_gallery/scene.js','Room')
const jobs=JSON.parse(fs.readFileSync('design.json'))
const queue=Object.entries(jobs).filter(([k])=>k.endsWith('0')).flatMap(([k,a])=>a.map(j=>[k,j]))
async function worker(p){
 await p.addScriptTag({content:js});await p.evaluate(()=>window.draw=Room.studio())
 while(queue.length){
 const [key,j]=queue.shift()
 const data=await p.evaluate(j=>{
 const c=document.createElement('canvas');c.width=832;c.height=520
 const ctx=c.getContext('2d',{willReadFrequently:true})
 const out=[]
 for(const l of [0,1])for(const t of [0,1,2,3,5]){
 const read=h=>{ctx.drawImage(draw(j,t,l,h),0,0);return ctx.getImageData(0,0,832,520).data}
 const a=read(-1)
 for(let i=0;i<j.n;i++){
 const b=read(i);let count=0
 for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>(l&&t===5?0:20))count++
 out.push({l,t,i,count})
 }
 }
 return out
 },j)
 fs.appendFileSync('visibility.jsonl',JSON.stringify({key,index:j.index,data})+'\n')
 }
}
fs.writeFileSync('visibility.jsonl','')
await Promise.all([laboratory(worker),laboratory(worker)])
