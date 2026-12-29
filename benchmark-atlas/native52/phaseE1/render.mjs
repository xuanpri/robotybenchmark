import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseE1/lens.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseE1/chart.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=await bundle(true)
const all=JSON.parse(fs.readFileSync('phaseE1/grid.json'))
const todo=process.argv.length>2?process.argv.slice(2):Object.keys(all).sort()
await Promise.all(Array.from({length:Math.min(10,todo.length)},()=>laboratory(async page=>{
 while(todo.length){
  const name=todo.shift(),path=(process.env.NEW?'phaseE1/optics/':'phaseE1/charts/')+name
  if(fs.existsSync(path+'.json')&&fs.existsSync(path+'.png')&&JSON.parse(fs.readFileSync(path+'.json')).every(({spec,idx},i)=>{const file=path+'-'+i+'.bin';return fs.existsSync(file)&&fs.statSync(file).size===(1+spec[4])*idx.length*3}))continue
  await page.goto('about:blank');await page.addScriptTag({content:code})
  const ref=await page.evaluate(name=>{Trial.init(name.slice(0,2));return Trial.calibrate(+name[2],+name[3]||0)},name)
  fs.writeFileSync(path+'.png',Buffer.from(ref,'base64'))
  const meta=[]
  for(const spec of all[name]){
   const idx=await page.evaluate(s=>sweep(s),spec)
   const out=path+'-'+meta.length+'.bin';fs.writeFileSync(out,'')
   if(idx.length)for(let k=0;k<=spec[4];k+=64){
    const rgb=await page.evaluate(([a,b])=>sliceRGB(a,b),[k,Math.min(k+64,spec[4]+1)])
    fs.appendFileSync(out,Buffer.from(rgb,'base64'))
   }
   meta.push({spec,idx})
  }
  fs.writeFileSync(path+'.json',JSON.stringify(meta))
  console.log(name,meta.map(x=>x.idx.length).join(','),new Date())
 }
})))
