import {laboratory} from '../../tools/browser.mjs'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const file=f=>pathToFileURL(resolve(f)).href
const plans=JSON.parse(readFileSync('style-review/logic/oracles.json'))
const sites=['15','19','39','52'].filter(n=>process.argv.length===2||process.argv.slice(2).includes(n))
const temp=mkdtempSync(resolve(tmpdir(),'atlas-l1-check-'))
try{
 execFileSync('tar',['-xf','style-review/gaps/pre-repair.tar','-C',temp,'collection/gallery.html'])
 await laboratory(async page=>{
  await page.unroute('**/*')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  async function enter(url,id,seed){
   await page.goto(file(url)+'?seed='+seed+'#'+id)
   await page.waitForFunction(id=>window.Atlas?.anchor()?.id===id&&+document.querySelector('#time').max>0,id)
  }
  for(const n of sites){
   const id=n+'-L1',captures=[]
   for(const path of [temp+'/collection/gallery.html','collection/gallery.html']){
    await enter(path,id,0)
    captures.push(await page.evaluate(async()=>{
     const frames=[]
     for(let k=0;k<=+document.querySelector('#time').max;k++){
      Atlas.seek(k)
      for(const eye of ['full','limited']){
       const c=document.getElementById(eye)
       const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
       frames.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.'))
      }
     }
     return frames
    }))
   }
   const changed=captures[0].filter((f,j)=>f!==captures[1][j]).length
   console.log(id,captures[0].length,'raw frames, changed',changed)
   assert.equal(changed,0)
  }
  for(const n of sites)for(const seed of [0,1]){
   const id=n+'-L2'
   await enter('collection/gallery-review.html',id,seed)
   const r=await page.evaluate(([seed,plan])=>{
    if(Atlas.anchor().seed!==seed)throw Error('seed')
    const el=id=>document.getElementById(id)
    const finished=()=>{Atlas.seek(+el('time').max);if(!el('clock').textContent.includes('success'))throw Error('failed');return ['full','limited'].map(id=>el(id).toDataURL())}
    const end=finished()
    el('mode').value='manual';el('mode').onchange()
    for(const [t,a,name] of plan){
     if(Atlas.anchor().seconds!==t)throw Error('timing '+a)
     const b=[...el('actions').children].find(x=>x.textContent===name)
     if(!b)throw Error('missing '+name)
     b.click();Atlas.seek(+el('time').max)
    }
    if(!finished().every((v,i)=>v===end[i]))throw Error('manual frame mismatch')
    return Atlas.anchor()
   },[seed,plans[id][seed].plan])
   console.log(id,seed,r.seconds,r.commands.join('/'),'manual = oracle')
   await page.selectOption('#mode','oracle')
   const k={15:seed?22:19,19:40,39:23,52:24}[n]
   await page.evaluate(k=>Atlas.seek(k),k)
   await page.screenshot({path:'style-review/gaps/'+id+'-'+seed+'.png',fullPage:true})
  }
  assert.deepEqual(errors,[])
 })
}finally{rmSync(temp,{recursive:true,force:true})}
