import {laboratory,root} from '../../tools/browser.mjs'
import {readFileSync} from 'node:fs'
await laboratory(async(page,browser)=>{
 await page.route('https://atlas.test/**',r=>{
  const path=new URL(r.request().url()).pathname.slice(1)
  if(!/^(embodied-v2\/report\.html|assets\/fonts\/embodied-report-zh\.otf|embodied-v2\/evidence\/[a-z]+-[12]\/gallery\.png)$/.test(path))return r.abort()
  return r.fulfill({body:readFileSync(root+path),contentType:path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.png')?'image/png':'font/otf'})
 })
 await page.goto('https://atlas.test/embodied-v2/report.html');await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.evaluate(()=>document.fonts.ready)
 const file=root+'embodied-v2/evidence/gallery-screenshots.pdf'
 const pdf=await page.pdf({path:file,printBackground:true,preferCSSPageSize:true,tagged:true})
 const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length
 if(pages!==11||await page.locator('figure img').count()!==20)throw Error('Unexpected screenshot booklet dimensions: '+pages)
 console.log(JSON.stringify({browser,pages,screenshots:20,bytes:pdf.length}))
})
