import {bundle} from '../bundle.mjs'
import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
process.chdir(new URL('..',import.meta.url).pathname)
const target=process.argv[2]||'release',js=['d26try','d26','repair','v24','v25'].includes(target)?await bundle(true):target.startsWith('tune')?null:await bundle(true,['before','camera','fine','detail','last'].includes(target)?target:!['before','release'].includes(target))
fs.mkdirSync('phaseA/'+target,{recursive:true})
const ids=process.argv.length>3?process.argv.slice(3):Array.from({length:52},(_,i)=>i+1)
const pages=[]
let ready,done
const wait=new Promise(r=>ready=r),finish=new Promise(r=>done=r)
const workers=Array.from({length:5},()=>laboratory(async p=>{
 pages.push(p);if(pages.length===5)ready()
 await finish
}))
try{
 await wait
 for(let id of ids){
  id=String(id).padStart(2,'0')
  const code=js||await bundle(true,'tune')
  if(!js)for(const ext of ['js','json'])fs.copyFileSync('tune.'+ext,'phaseA/'+target+'/'+id+'.src.'+ext)
  const ws=JSON.parse(fs.readFileSync('phaseD/candidates/'+id+'.json'))
  const rows=await Promise.all(pages.map(async(p,j)=>{
   await p.goto('about:blank');await p.addScriptTag({content:code})
   await p.evaluate(id=>Trial.init(id),id)
   const out=[],evidence=[]
   for(const n of [3,2]){
    const jobs=Object.entries(ws).filter(([g])=>g[1]==n).flatMap(([g,a])=>a.map(w=>({...w,g})))
    if(!['before','release'].includes(target)){
     const frames=await p.evaluate(([jobs,j])=>Trial.series(jobs,j),[jobs,j])
     for(const f of frames){
      const dir='phaseA/'+target+'/frames/'+id+'/'+f.g+'/'+f.i
      fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/'+j+'.png',Buffer.from(f.png,'base64'));delete f.png;evidence.push(f)
     }
    }
    if(target==='release'&&JSON.parse(fs.readFileSync('phaseA/release.json'))[id]!=='before'){
     await p.evaluate(([jobs,j])=>{Trial.series(jobs,j)},[jobs,j])
    }
    out.push(...await p.evaluate(([jobs,j])=>Trial.probes(jobs,j),[jobs,j]))
   }
   return {out,evidence}
  }))
  if(!['before','release'].includes(target))fs.writeFileSync('phaseA/'+target+'/'+id+'.probe',JSON.stringify(rows.flatMap(x=>x.evidence)))
  const all=rows.flatMap(x=>x.out)
  fs.writeFileSync('phaseA/'+target+'/'+id+'.gz',gzipSync(JSON.stringify(all)))
  if(!['before','release'].includes(target)){
   const {execFileSync}=await import('node:child_process')
   console.log(execFileSync(process.env.HOME+'/miniconda3/envs/opsd/bin/python',['phaseD/testCandidates.py',target,id]).toString().trim())
  }
  console.log(id,all.length,all[0].sizes,all[0].spans.map(x=>x.filter((_,i)=>i%2).reduce((a,b)=>a+b,0)))
 }
}finally{done();await Promise.all(workers)}
