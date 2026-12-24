import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=new URL('./',import.meta.url)
const ids=Object.keys(Object.groupBy(JSON.parse(readFileSync(new URL('../sets-v3/design.json',root))),r=>r['设计 ID'])).sort()
const selected=process.argv.slice(3)
const folder=process.argv[2]||'final'
await laboratory(async page=>{
 await page.unroute('**/*')
 await page.goto(new URL('../sets-v4/review.html',root).href)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 for(const id of selected.length?selected:ids){
  const [task,level]=id.split('-')
  const data=JSON.parse(readFileSync(new URL(folder+'/'+id+'.json',root)))
  await page.selectOption('#task',task);await page.selectOption('#level',level);await page.selectOption('#mode','oracle')
  const dir=new URL('replay/'+id+'/',root);mkdirSync(dir,{recursive:true})
  const failureTick=data.rows.filter(r=>r.tick>0&&r.tick<data.tick).sort((a,b)=>a.limited-b.limited||b.tick-a.tick)[0]?.tick??0
  const stages={initial:0,[data.onset===null?'no-onset':'hidden']:data.onset??failureTick,decision:Math.max(0,data.tick-1),...Object.fromEntries((data.later||[]).map(({a,tick})=>[a+'-'+tick,tick]))}
  for(const [kind,tick] of Object.entries(stages)){
   await page.locator('#time').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},tick)
   const jpg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1024;c.height=320;const g=c.getContext('2d');g.drawImage(document.querySelector('#full'),0,0);g.drawImage(document.querySelector('#limited'),512,0);return c.toDataURL('image/jpeg',.97).split(',')[1]})
   writeFileSync(new URL(kind+'.jpg',dir),Buffer.from(jpg,'base64'))
  }
  const cmds=await page.locator('#markers button').allTextContents()
  await page.selectOption('#mode','manual')
  for(const c of cmds.slice(0,-1)){await page.getByRole('button',{name:c.split(' s · ')[1],exact:true}).click()
   await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})}
  assert.match(await page.locator('#clock').innerText(),/success/)
  writeFileSync(new URL('frames.json',dir),JSON.stringify({id,stages,manual:cmds.slice(0,-1)}))
 }
 assert.deepEqual(errors,[])
})
