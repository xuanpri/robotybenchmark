import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=(await bundle(true)).replace('/*___*/','')
import {createHash} from 'node:crypto'
const hashes={}
const todo=process.argv.slice(2)
if(!todo.length)for(let s=1;s<=52;s++)todo.push(String(s).padStart(2,'0'))
await Promise.all(Array.from({length:5},()=>laboratory(async page=>{
 while(todo.length){
  const id=todo.shift(),dest='phaseD/contrast/'+id
  if(fs.existsSync(dest+'.json'))continue
  for(const r of JSON.parse(fs.readFileSync('phaseA/d26/'+id+'.json')))r.sha.forEach((x,j)=>hashes['frames/'+r.id.replaceAll('-','/')+'/'+j+'.png']=x)
  const ws=JSON.parse(fs.readFileSync('phaseD/worlds/'+id+'.json')),summary=[]
  for(let j=0;j<5;j++){
   if(id!=='36'||!j){await page.goto('about:blank');await page.addScriptTag({content:code});await page.evaluate(id=>Trial.init(id),id)}
   for(const n of [3,2]){
    const batch=Object.entries(ws).filter(([k])=>k[1]==n).flatMap(([g,a])=>a.map(w=>({...w,g})))
    const rows=await page.evaluate(([a,j])=>Trial.capture(a,j,true),[batch,j])
    if(n===3&&id!=='36')await page.evaluate(([a,j])=>{Trial.probes(a,j)},[batch,j])
    for(const {png,full,...x} of rows){
     const p=id+'/'+x.g+'/'+x.i+'/'+j+'.png',file='phaseD/contrast/'+p
     fs.mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true})
     fs.writeFileSync(file,Buffer.from(png,'base64'))
     const sha=s=>createHash('sha256').update(Buffer.from(s,'base64')).digest('hex')
     summary.push({...x,sha:sha(png),same:sha(full)===hashes['frames/'+p]})
    }
   }
  }
  fs.writeFileSync(dest+'.json',JSON.stringify(summary))
  console.log(id,summary.filter(x=>!x.same).length,[0,1,2,3,4].map(j=>summary.filter(x=>x.j===j&&Math.min(...x.seen)>=12).length))
 }
})))
