import {laboratory,bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('./',import.meta.url)),js=await bundle('../batches/kitchen-v3/optical.js','Lab')
const foot=await bundle('../batches/kitchen-v3/foot.js','Foot')
await laboratory(async(page,browser)=>{
 page.setDefaultTimeout(300000)
 for(const level of process.argv.includes('--gallery-only')?[]:[1,2]){
  const dir=root+'evidence/04-L'+level+'/',report=JSON.parse(readFileSync(dir+'branches.json'))
  await page.goto('https://atlas.test/');await page.addScriptTag({content:js})
  await page.addScriptTag({content:foot});const contact=await page.evaluate(l=>Foot.check(l),level);writeFileSync(dir+'footing.json',JSON.stringify(contact))
  const cert=await page.evaluate(([l,r])=>Lab.verify(l,r),[level,report])
  writeFileSync(dir+'certificate.json',JSON.stringify({...cert,browser,opticalBundleSHA256:createHash('sha256').update(js).digest('hex'),enumerationSHA256:createHash('sha256').update(readFileSync(dir+'branches.json')).digest('hex')})+'\n');console.log(level,cert.status,cert.rows.length,cert.failures.slice(0,3))
  const film=await page.evaluate(l=>Lab.film(l),level);mkdirSync(dir+'frames',{recursive:true})
  film.frames.forEach((f,i)=>{writeFileSync(dir+'frames/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(f.jpeg,'base64'));delete f.jpeg})
  writeFileSync(dir+'trajectory.json',JSON.stringify(film,null,1))
 }
 if(process.argv.includes('--science-only'))return
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000);await page.unroute('**/*');await page.goto(pathToFileURL(root+'gallery.html').href)
 for(const level of [1,2]){
  const dir=root+'evidence/04-L'+level+'/',report=JSON.parse(readFileSync(dir+'branches.json'))
  await page.selectOption('#level',String(level));await page.selectOption('#mode','oracle')
  await page.click('#play');await page.waitForFunction(()=>Number(document.querySelector('#time').value)>0);await page.click('#play')
  await page.locator('#time').evaluate(s=>{s.value=12;s.dispatchEvent(new Event('input'))})
  assert.match(await page.textContent('#clock'),/^3.00/)
  await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:dir+'gallery.png'})
  await page.selectOption('#mode','manual')
  for(const a of report.worlds[0].wins[0])await page.click('[data-action="'+a+'"]')
  assert.equal(await page.textContent('#state'),'success')
  console.log('Gallery manual + replay + seek',level,'OK')
 }
 assert.deepEqual(errors,[])
})
