import {laboratory,bundle} from '../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const js=await bundle('../full-transfer/solve.js','Solve')
await laboratory(async (p,version)=>{
 await p.route('https://atlas.test/gallery.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('../collection/gallery.html')}))
 await p.goto('https://atlas.test/gallery.html#01-L2')
 await p.addScriptTag({content:js})
 const out=[]
 for(let seed=0;seed<8;seed++){
 const {frames,valid}=await p.evaluate(seed=>{
 const el=document.getElementById('seed');el.value=seed;el.onchange()
 if(!document.title||!document.getElementById('title').textContent.includes('01-L2'))throw Error('Gallery')
 const frames=[0,1,2,3].map(t=>{Atlas.seek(t*4);if(+Atlas.anchor().tick!==4*t)throw Error('clock');return document.getElementById('full').toDataURL().split(',')[1]})
 return {frames,valid:Solve.solve(seed)}
 },seed)
 frames.forEach((data,t)=>fs.writeFileSync('oven/'+seed+'-'+t+'.png',Buffer.from(data,'base64')))
 console.log(seed,valid);out.push({seed,valid,version})
 }
 fs.writeFileSync('oven/worlds.json',JSON.stringify(out))
})
