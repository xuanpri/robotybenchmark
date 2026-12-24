import {laboratory} from '../../tools/browser.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const base=new URL('./',import.meta.url),edition=process.argv[2],before=edition.startsWith('before'),folder=new URL('review/'+edition+'/',base)
mkdirSync(folder,{recursive:true})
const level=edition.endsWith('-L2')?2:1
const catalog=JSON.parse(readFileSync(new URL('design.json',base))),meta=[]
await laboratory(async page=>{
 if(edition.includes('blind'))await page.addInitScript(()=>{CanvasRenderingContext2D.prototype.fillText=()=>{};CanvasRenderingContext2D.prototype.strokeText=()=>{}})
 await page.unroute('**/*')
 async function save(key,role,canvas){const data=await page.locator('#'+canvas).evaluate(c=>c.toDataURL('image/png').split(',')[1]);writeFileSync(new URL(key+'-'+role+'.png',folder),Buffer.from(data,'base64'))}
 // The Gallery manual mode is left at a real action boundary for both Limited samples.
 for(const spec of [{key:'04',kitchen:true},...catalog.filter(r=>r['设计 ID'].endsWith('L1')).map(r=>({key:r['设计 ID'].slice(0,2)}))]){
  const {key,kitchen}=spec;if(process.argv[3]&&key!==process.argv[3])continue
  const dir=kitchen?(before?'04':'kitchen-v3'):(before?'expansion30':'sets-v3')
  const root=new URL('../'+dir+'/',base)
  const origin=root
  const tr=JSON.parse(readFileSync(new URL('evidence/'+key+'-L'+level+'/trajectory.json',origin)))
  const commands=tr.commands.map(r=>({a:r.a??r.id,t:r.before?.t??r.start}))
  const cut=commands.findIndex(r=>!['observe','walk','wait'].includes(r.a))
  await page.goto(new URL('gallery.html',root).href);await page.selectOption('#level',kitchen?String(level):key+'-L'+level);await page.selectOption('#mode','manual')
  await save(key,'full','full')
  for(const [i,r] of commands.slice(0,cut).entries()){
   await page.click('[data-action="'+r.a+'"]')
   if(!kitchen)await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
   if(i===0)await save(key,'history','limited')
  }
  await save(key,'decision','limited')
  const clock=await page.textContent('#clock');if(Number.parseFloat(clock)!==commands[cut].t)throw Error('decision clock mismatch '+key+' '+clock)
  meta.push({key,history:1,decision:commands[cut].t,action:commands[cut].a})
 }
 for(const id of ['oven','conveyor','dock','green']){
  if(level===2||process.argv[3]&&id!==process.argv[3])continue
  await page.goto(new URL('../../gallery-panorama-review.html',base).href);await page.selectOption('#level',id+'-1');await save(id,'full','full')
  await page.locator('#marks button').filter({hasText:/^观察 /}).click();await save(id,'history','limited')
  const b=page.locator('#marks button').filter({hasText:/^提交 /});const label=await b.textContent();await b.click();await save(id,'decision','limited')
  meta.push({key:id,history:1,decision:label,reference:true})
 }
})
const index=new URL('index.json',folder)
const out=process.argv[3]?JSON.parse(readFileSync(index)).map(row=>meta.find(m=>m.key===row.key)??row):meta
writeFileSync(index,JSON.stringify(out,null,2))
