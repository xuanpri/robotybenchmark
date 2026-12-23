import {bundle,laboratory,root} from '../../tools/browser.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
const base=root+'embodied-v2/evidence/',js=await bundle('../embodied-v2/verify.js','Check')
const digest=createHash('sha256').update(js).digest('hex')
const args=process.argv.slice(2)
await laboratory(async(page,browser)=>{
 for(const key of readdirSync(base).filter(k=>/-[12]$/.test(k))){
  if(args.length&&!args.includes(key))continue
  const dir=base+key+'/',out=dir+'certification.json'
  if(existsSync(out)&&JSON.parse(readFileSync(out)).digest===digest)continue
  await page.goto('https://atlas.test/');await page.addScriptTag({content:js})
  const h=JSON.parse(readFileSync(dir+'headless.json'))
  const result=await page.evaluate(h=>Check.verify(h),h)
  writeFileSync(out,JSON.stringify({...result,digest,browser},null,1)+'\n')
  console.log(key,result.eligibility,result.reasons.join(','))
 }
})
