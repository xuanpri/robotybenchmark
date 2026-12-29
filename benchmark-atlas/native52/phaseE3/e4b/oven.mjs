import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
process.chdir(new URL('../..',import.meta.url).pathname)
const root='phaseE3/e4b/'+(process.env.RUN||'test')+'/',read=p=>fs.readFileSync(p,'utf8')
const url=new URL('../../bundle.mjs',import.meta.url)
const instrumented=read('variables.js').replace('p?1.17-1.28*u:.65+1.28*u','.65+1.28*u-2.08*u*Math.min(t,1)*p')
if(!instrumented.includes('2.08*u'))throw Error('oven model not found')
const hook=['phaseA/probe.js','phaseB/probe.js','phaseD/cameras.js','phaseE1/lens.js'].map(read).join('\n')+'\n'+read('phaseE3/oven/calibration.js')
const src=read(url).replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")',JSON.stringify(hook.replace('for(const n of [3,2]){','for(const n of new Set(Object.keys(worlds).map(g=>+g[1]))){'))).replace('const p=arg.path.slice(root.length),inject=hooks[p]', 'const p=arg.path.slice(root.length),inject=hooks[p];if(p==="native52/variables.js")return {contents:'+JSON.stringify(instrumented)+'}')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
export const code=await bundle(true),sha=b=>createHash('sha256').update(b).digest('hex')
const sites=process.argv.slice(2)
if(process.env.CHART!=='1'&&!sites.length||sites.some(s=>s!=='01'||!fs.existsSync(root+'base/'+s+'/worlds.json')))throw Error('Only 01 permitted')
const pages=[],workers=[],size=process.env.CHART?0:(+process.env.PAGES||5)
let release;const stop=new Promise(r=>release=r)
try{
 await Promise.all(Array.from({length:size},(_,i)=>new Promise((resolve,reject)=>{workers.push(laboratory(async page=>{pages[i]=page;resolve();await stop}).catch(reject))})))
 for(const sid of sites){
  const todo=[]
  for(const pool of ['base']){
   const path=root+pool+'/'+sid+'/',ws=JSON.parse(read(path+'worlds.json'))
   for(let j=0;j<5;j++)todo.push({path,ws,j})
  }
  await Promise.all(pages.map(async page=>{
   while(todo.length){
    const {path,ws,j}=todo.shift(),dest=path+j+'.gz'
    if(fs.existsSync(dest)&&!process.env.FORCE)continue
    async function init(){await page.goto('about:blank');await page.addScriptTag({content:code});await page.evaluate(s=>Trial.init(s),sid)}
    await init();const out={frames:[],probes:[]}
    for(const n of [3,2]){
     if(n===2)await init()
     const batch=Object.entries(ws).filter(([g])=>+g[1]===n).flatMap(([g,a])=>a.map(w=>({...w,g})))
     const frames=await page.evaluate(([b,j])=>Trial.capture(b,j,true),[batch,j])
     for(const {png,full,...q} of frames){
      for(const [eye,str] of [['full',full],['limited',png]]){
       const dir=path+eye+'/'+q.g+'/'+q.i+'/',b=Buffer.from(str,'base64')
       fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+j+'.png',b);q[eye]=sha(b)
      }
      out.frames.push(q)
     }
     out.probes.push(...await page.evaluate(([b,j])=>Trial.probes(b,j),[batch,j]))
    }
    out.geometry=[]
    for (const n of [2,3]){
     await init()
     const sub=Object.fromEntries(Object.entries(ws).filter(([g])=>+g[1]===n))
     out.geometry.push(...await page.evaluate(([ws,j])=>Trial.examine(ws,j,true),[sub,j]))
    }
    out.build=sha(code)
    fs.writeFileSync(dest,gzipSync(JSON.stringify(out)))
    console.log(sid,path,j,new Date().toISOString())
   }
  }))
 }
}finally{release();await Promise.all(workers)}
