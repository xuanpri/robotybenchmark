import {bundle,laboratory} from '../../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const here=n=>new URL(n,import.meta.url)
const optics=await bundle('../batches/04-stall/optics.js','Optics')
await laboratory(async page=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addScriptTag({content:optics})
 const audit=[]
 for(const level of [1,2])audit.push(await page.evaluate(l=>Optics.sample(l),level))
 writeFileSync(here('evidence/optics.json'),JSON.stringify(audit,null,2))
 console.log(JSON.stringify(audit.map(a=>({level:a.level,later:a.later,feet:a.feet}))))
 await page.unroute('**/*')
 for(const a of audit){
  await page.goto(here('gallery.html').href+'#04-L'+a.level)
  await page.waitForFunction(l=>document.getElementById('title')?.textContent.startsWith('04-L'+l),a.level)
  const onset=a.rows.find(r=>r.t>1&&r.limited.every(v=>v===0)&&a.rows.filter(s=>s.t>=r.t).every(s=>s.limited.every(v=>v===0)))
  assert(onset&&onset.t<a.first.start-.25);assert.deepEqual(a.boundary.limited,[0,0])
  assert(a.rows.every(r=>r.full.every(n=>n>30)))
  assert(a.later.every(r=>r.limited.every(n=>n===0)&&r.full.every(n=>n>30)))
  assert(a.feet.every(f=>f.outcome==='success'&&f.maxGap<.055))
  const stages=[['initial',0],['hidden',onset.t],['decision',a.first.start-.25],...a.later.map(r=>[r.action,r.t])]
  for(const [label,t] of stages){
   await page.locator('#time').evaluate((el,t)=>{el.value=t*4;el.dispatchEvent(new Event('input'))},t)
   for(const eye of ['full','limited']){
    const png=await page.locator('#'+eye).evaluate(c=>c.toDataURL('image/png').split(',')[1])
    writeFileSync(here('evidence/L'+a.level+'-'+label+'-'+eye+'.png'),Buffer.from(png,'base64'))
   }
  }
  const commands=await page.locator('#markers button').allTextContents()
  await page.selectOption('#mode','manual')
  for(const c of commands.slice(0,-1)){
   await page.getByRole('button',{name:c.split(' s · ')[1],exact:true}).click()
   await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
  }
  assert.match(await page.locator('#clock').innerText(),/success/)
  console.log('L'+a.level+' hidden onset',onset.t,'manual replay OK')
 }
 assert.deepEqual(errors,[])
})
