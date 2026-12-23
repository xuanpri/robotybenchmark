import {bundle,laboratory,root} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const rows=JSON.parse(readFileSync(root+'evidence/levels.json')),code=await bundle('visual-level.js','Audit')
await laboratory(async(page,browser)=>{
 await page.addScriptTag({content:code})
 const index=[]
 for(const row of rows){
  const dir=root+'evidence/levels/'+row.id+'-'+row.level+'/',report=JSON.parse(readFileSync(dir+'validation.json'))
  const counts=(row.certificate??[]).map(i=>report.rows[i].full.filter(p=>p.outcome==='running').length)
  const result=await page.evaluate(([r,c,w])=>Audit.visual(r,c,w),[row,counts,report.rows.map(r=>r.successful)])
  const {frames,...brief}=result
  writeFileSync(dir+'visual.json',JSON.stringify({browser,source:createHash('sha256').update(code).digest('hex'),...result}))
  index.push({id:row.id,level:row.level,...brief})
  console.log(row.id,row.level,brief.status,brief.reasons)
 }
 writeFileSync(root+'evidence/visual-levels.json',JSON.stringify(index,null,2))
})
