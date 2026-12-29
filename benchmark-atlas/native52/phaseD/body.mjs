import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
process.chdir(new URL('..',import.meta.url).pathname)
// Use the shipping bundle hooks in memory. Never write into the scene or renderer.
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('root+"native52/phaseA/probe.js"','root+"native52/phaseB/probe.js"')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=await bundle(true)
const ids=process.argv.length>2?process.argv.slice(2):Array.from({length:52},(_,i)=>String(i+1).padStart(2,'0'))
const versions=JSON.parse(fs.readFileSync('phaseA/release.json'))
await laboratory(async p=>{
 for(const id of ids){
  const worlds=JSON.parse(fs.readFileSync('phaseD/worlds/'+id+'.json'))
  const init=async()=>{await p.goto('about:blank');await p.addScriptTag({content:code});return p.evaluate(id=>Trial.init(id),id)}
  const info=await init()
  const native=await p.evaluate(()=>Trial.nativeB())
  const frames=[]
  for(let j=0;j<5;j++){
    if(!j||versions[id]!=='before')await init()
    frames.push(...await p.evaluate(([w,j,revised])=>Trial.examine(w,j,revised),[worlds,j,versions[id]!=='before']))
  }
  if(frames.length!==5*Object.values(worlds).flat().length)throw Error(id)
  fs.writeFileSync('phaseD/raw/'+id+'.json.gz',gzipSync(JSON.stringify({info,native,frames})))
  console.log(id,info.kind||'legacy',frames.length,native.length)
 }
})
