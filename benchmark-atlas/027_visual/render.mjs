import fs from 'node:fs'
import {bundle,laboratory} from '../tools/browser.mjs'
const js=await bundle('../027_visual/scene.js','Room'),mode=process.argv[2]
const jobs=JSON.parse(fs.readFileSync('design.json'))
const keys=mode==='test'?['N3D1P1']:mode==='limited'?[...new Set(JSON.parse(fs.readFileSync('top3.json')).map(g=>g.slice(2)))]:Object.keys(jobs)
const queue=keys.flatMap(k=>jobs[k].slice(0,mode==='test'?1:9).map(j=>[k,j]))
async function worker(p){
 await p.addScriptTag({content:js});await p.evaluate(()=>window.draw=Room.studio())
 while(queue.length){
  const [k,j]=queue.shift(),dir='frames/'+mode+'/'+k+'/'+j.index
  fs.mkdirSync(dir,{recursive:true})
  for(const l of mode==='test'?[false,true]:[mode==='limited'||mode==='optics']){
   for(const t of mode==='test'?[0,1,2,3,5,6,j.gold+3]:[0,1,2,3,5]){
    const [png,counts]=await p.evaluate(([j,t,l,test])=>{
     const snap=h=>draw(j,t,l,h).toDataURL()
     const png=snap(-1),counts=[]
     if(draw(j,t,l,-1,1+j.winner%j.n,15).toDataURL()!==png&&t<=5)throw Error("future action leak")
     if(l&&t===5&&snap(-2)!==png)throw Error('leak')
     if(!l||t<5){
      const c=document.createElement('canvas');c.width=832;c.height=520
      const ctx=c.getContext('2d',{willReadFrequently:true})
      const read=h=>{ctx.drawImage(draw(j,t,l,h),0,0);return ctx.getImageData(0,0,832,520).data}
      const a=read(-1)
      for(let i=0;i<j.n;i++){const b=read(i);let n=0,total=0,y=0;for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>25){n++;total+=(k/4)%832;y+=Math.floor(k/3328)}counts.push([n,total/n,y/n])}
     }
     return [png.split(',')[1],counts]
    },[j,t,l,mode==='test'])
    fs.writeFileSync(dir+'/'+(mode==='test'?+l+'-':'')+t+'.png',Buffer.from(png,'base64'))
    console.log(JSON.stringify([k,j.index,t,counts]))
   }
  }
 }
}
await Promise.all(Array.from({length:mode==='test'?1:3},()=>laboratory(worker)))
