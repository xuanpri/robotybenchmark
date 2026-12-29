import {bundle,laboratory} from '../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const code=await bundle('../experiment52/render.js','Trial')
const ids=process.argv.slice(2).map(Number)
const queue=ids.flatMap(s=>[2,3].map(n=>[s,n]))
const worker=async()=>laboratory(async page=>{
 await page.addScriptTag({content:code})
 while(queue.length){
  const [s,n]=queue.shift(),id=String(s).padStart(2,'0')
  const worlds=JSON.parse(fs.readFileSync('worlds/'+id+'.json'))
  try{
   await page.evaluate(a=>Trial.init(...a),[s,n])
   for(const [group,list] of Object.entries(worlds))if(+group[1]===n){
    for(const w of list){
     const dir='frames/'+id+'/'+group+'/'+w.index
     if(process.env.RERUN&&!JSON.parse(fs.readFileSync("rerun.json"))[s].includes(w.index))continue
     if(process.env.SAMPLE&&w.index>0)continue
     if(fs.existsSync(dir+'/audit.json')&&!process.env.FORCE)continue
     fs.mkdirSync(dir,{recursive:true})
     const rows=await page.evaluate(w=>Trial.frames(w,true),w)
     for(const [j,row] of rows.entries()){
      fs.writeFileSync(dir+'/'+j+'.png',Buffer.from(row.full,'base64'));delete row.full
      if(row.limited){fs.writeFileSync(dir+'/'+j+'.webp',Buffer.from(row.limited,'base64'));delete row.limited}
     }
     fs.writeFileSync(dir+'/audit.json',JSON.stringify(rows))
    }
    console.log(new Date().toISOString(),id,group)
   }
  }catch(e){console.error(id,n,e.message);process.exitCode=1}
 }
})
await Promise.all(Array.from({length:Math.min(queue.length,+(process.env.WORKERS||6))},worker))
