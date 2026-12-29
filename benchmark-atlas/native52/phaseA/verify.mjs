import {bundle} from '../bundle.mjs'
import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
process.chdir(new URL('..',import.meta.url).pathname)
const js=await bundle(true),read=p=>JSON.parse(fs.readFileSync(p)),ids=Object.keys(read('phaseA/release.json')).sort()
const hashes=read('jobs.json').hashes
await Promise.all(Array.from({length:6},()=>laboratory(async p=>{
 while(ids.length){
  const id=ids.shift(),groups=read('worlds/'+id+'.json')
  await p.reload();await p.addScriptTag({content:js});await p.evaluate(id=>Trial.init(id),id)
  for(const n of [3,2]){
   const j=+id%5
   const ws=Object.entries(groups).filter(([g])=>g[1]==n).map(([g,a])=>({...a[0],g}))
   const rows=await p.evaluate(([jobs,j])=>Trial.series(jobs,j),[ws,j])
   if(n===3&&read('phaseA/release.json')[id]!=='before')await p.evaluate(([jobs,j])=>Trial.probes(jobs,j),[ws,j])
   for(const r of rows){
    const path='frames/'+id+'/'+r.g+'/0/'+j+'.png'
    if(!r.restore||!r.pose||!r.staticOK||createHash('sha256').update(Buffer.from(r.png,'base64')).digest('hex')!==hashes[path]){fs.writeFileSync('/tmp/qa-'+path.replaceAll('/','-'),Buffer.from(r.png,'base64'));console.log('FAIL',path,r.restore,r.pose,r.staticOK);process.exitCode=1}
   }
  }
  console.log(id,'4')
 }
})))
