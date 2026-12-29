import {laboratory} from '../tools/browser.mjs'
import {readFileSync as read,writeFileSync as save} from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const ids=Array.from({length:52},(_,i)=>String(i+1).padStart(2,'0')),html=read('../collection/gallery.html')
await Promise.all(Array.from({length:5},()=>laboratory(async p=>{
 await p.route('https://atlas.test/original',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
 while(ids.length){
  const id=ids.shift(),base='baseline/'+id+'/',meta=JSON.parse(read(base+'meta.json'))
  await p.goto('https://atlas.test/')
  await p.goto('https://atlas.test/original#'+id+'-L2')
  const rows=await p.evaluate(times=>times.map(t=>{Atlas.seek(t*4);return ['full','limited'].map(key=>document.getElementById(key).toDataURL().split(',')[1])}),meta.times)
  const equal=rows.map((row,j)=>row.map((b,i)=>read(base+(i?'limited':'full')+j+'.png').equals(Buffer.from(b,'base64'))))
  console.log(id,equal.flat().filter(Boolean).length)
  save(base+'match.json',JSON.stringify(equal))
 }
})))
