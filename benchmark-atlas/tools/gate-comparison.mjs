import {bundle,laboratory,root} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>JSON.parse(readFileSync(p)),dir=root+'evidence/calibration/'
const dev=read(dir+'dev.json').pairs.find(p=>p.template==='gate')
const plan=read(root+'../benchmark-stage2/evidence/pilot/visual-plan.json').plans.find(p=>p.pairId===dev.pairId)
const frame=plan.members[0].find(s=>s.view.glass==='TRANSPARENT'&&s.gate.openRatio>0&&s.gate.openRatio<1)
if(!frame)throw Error('No clear observation on the selected development episode')
const code=await bundle('gate-comparison.js','Comparison')
await laboratory(async(page,browser)=>{
 await page.addScriptTag({content:code})
 const images=await page.evaluate(f=>Comparison.compare(f),frame)
 for(const [name,img] of Object.entries(images))writeFileSync(dir+'matched-'+name+'.png',Buffer.from(img.split(',')[1],'base64'))
 writeFileSync(dir+'matched-views.json',JSON.stringify({browser,pairId:dev.pairId,member:0,tick:frame.tick,frame,images:Object.keys(images)},null,2))
})
