import {belowFloor} from './visibility.js'
import {root,bundle,laboratory} from '../tools/browser.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
const js=await bundle('../panorama-review/scene.js','Review')
const output=process.env.ATLAS_AUDIT_OUTPUT||root+'panorama-review/visibility.json'
const results=existsSync(output)?JSON.parse(readFileSync(output,'utf8')):{}
await laboratory(async page=>{
 await page.addScriptTag({content:js});page.setDefaultTimeout(240000)
 for(const id of await page.evaluate(()=>Review.catalog.map(x=>x.id))){
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  await page.reload();await page.addScriptTag({content:js})
  for(const level of [1,2]){
   const key=id+'-'+level
   const result=await page.evaluate(([id,level])=>{
    const live=Review.openLevel(id,level),rows=[]
    try{for(let frame=0;frame<=live.end();frame++){
     live.s.sync(live.e.sample(frame/Review.hz))
     const full=live.s.render('full'),total=live.s.evidence('full',full,null,10)
     const targets=Array.from({length:live.s.targetCount},(_,i)=>live.s.targetCount===1?total:live.s.evidence('full',null,i,10))
     const row={t:frame/Review.hz,total,targets}
     if(id==='fire'){
      row.smoke=live.e.sample(row.t).dynamics.smoke
      row.exitPixels=row.smoke.map((q,i)=>q===0?live.s.evidence('full',null,live.s.targetCount+i,10):null)
     }
     rows.push(row)
    }
    return {seed:0,phases:live.phases(),rows}
    }finally{live.s.dispose()}
   },[id,level])
   results[key]=result;writeFileSync(output,JSON.stringify(results)+'\n')
   const bad=result.rows.filter(belowFloor)
   console.log(key,result.rows.length,'below',bad.length,JSON.stringify(bad.slice(0,2)))
  }
 }
})
