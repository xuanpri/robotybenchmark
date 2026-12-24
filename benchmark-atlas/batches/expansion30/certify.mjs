import {laboratory,bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const rows=JSON.parse(readFileSync(new URL('design.json',import.meta.url))),js=await bundle('../batches/expansion30/verify.js','Lab')
await laboratory(async(page,browser)=>{

 for(const r of rows){
  const id=r['设计 ID'];if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  const base=new URL('evidence/'+id+'/',import.meta.url),branches=readFileSync(new URL('branches.json',base))
  await page.goto('https://atlas.test/');await page.addScriptTag({content:js})
  const cert=await page.evaluate(report=>Lab.certify(report),JSON.parse(branches))
  writeFileSync(new URL('certificate.json',base),JSON.stringify({...cert,browser,codeSHA256:createHash('sha256').update(js).digest('hex'),branchesSHA256:createHash('sha256').update(branches).digest('hex')}))
  console.log(id,cert.status,cert.failures.map(f=>f.test))
 }
})
