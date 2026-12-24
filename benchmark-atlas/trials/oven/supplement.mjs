import {laboratory,bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const js=await bundle('../trials/oven/verify.js','Test'),h=JSON.parse(readFileSync('oven-2/headless.json'))
h.blindCandidate=h.pairs.find(p=>p.members.join()==='1,3')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 const r=await page.evaluate(h=>Test.verify(h),h)
 writeFileSync('oven-2/diagnostic-1-3.json',JSON.stringify({...r,diagnosticOnly:true}))
 console.log(r.members,r.eligibility,r.reasons,r.historyDifference)
})
