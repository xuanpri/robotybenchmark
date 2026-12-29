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
  const worlds=JSON.parse(fs.readFileSync('worlds/'+id+'.json'))
  const init=async()=>{await p.goto('about:blank');await p.addScriptTag({content:code});return p.evaluate(id=>Trial.init(id),id)}
  const info=await init()
  const native=await p.evaluate(()=>Trial.nativeB())
  const bad=native.filter(x=>x.cuts.length||x.wheels.some(a=>!a.hit||Math.abs(a.hit[0])>.02))
  console.log(id,bad.length,JSON.stringify(bad.slice(0,3).map(x=>[x.t,x.wheels.map(a=>a.hit?.[0]),x.cuts.length])))
  fs.writeFileSync('repair/'+id+'.native.json',JSON.stringify(native))
 }
})
