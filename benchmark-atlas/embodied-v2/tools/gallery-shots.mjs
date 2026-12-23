import {readFileSync,writeFileSync} from 'node:fs'
import {laboratory,root} from '../../tools/browser.mjs'
const base=root+'embodied-v2/evidence/'
await laboratory(async(page,browser)=>{
 const errors=[],results=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('https://atlas.test/gallery.html',r=>r.fulfill({contentType:'text/html',body:readFileSync(root+'gallery.html')}))
 await page.setViewportSize({width:1304,height:904});await page.goto('https://atlas.test/gallery.html')
 await page.evaluate(()=>document.fonts.ready)
 for(const key of await page.locator('#level option').evaluateAll(opts=>opts.map(o=>o.value))){
  await page.selectOption('#level',key)
  const button=page.locator('#markers button').filter({hasText:'Commit / execute'})
  await button.click()
  const observed=await page.evaluate(()=>({level:document.querySelector('#level').value,clock:document.querySelector('#clock').textContent,mode:document.querySelector('#mode').value,labels:[...document.querySelectorAll('figcaption')].map(o=>o.textContent),pixels:[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height])}))
  const t=JSON.parse(readFileSync(base+key+'/trajectory.json'))
  if(observed.level!==key||observed.clock.split(' ')[0]!==t.phases.commit.toFixed(2)||observed.labels.join('/')!=='FULL OBSERVATION/LIMITED OBSERVATION'||observed.mode!=='oracle')throw Error(JSON.stringify(observed))
  await page.screenshot({path:base+key+'/gallery.png'})
  results.push(observed);console.log(key,observed.clock)
 }
 if(errors.length)throw Error(errors.join('\n'))
 writeFileSync(base+'logs/gallery-20.json',JSON.stringify({browser,viewport:[1304,904],errors,results},null,1))
})
