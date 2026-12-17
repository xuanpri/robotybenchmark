import {build} from 'vite'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const html=await readFile('dist/index.html','utf8')
const script=html.match(/<script [^>]*src="\/([^"]+)"><\/script>/)
const js=await readFile('dist/'+script[1],'utf8')
const file='evidence/tracks.html'
await writeFile(file,html.replace('<body>','<body data-version="2" data-gallery="true">').replace(script[0],'').replace('</html>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script></html>'))
if(process.argv.includes('--bundle-only'))process.exit(0)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const checks=await build({logLevel:'error',build:{write:false,lib:{entry:'scripts/check-visibility.ts',formats:['iife'],name:'visibility'}}})
 for(let i=1;i<=3;i++){
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  await page.goto(pathToFileURL(file).href+'?track='+i)
  await page.waitForSelector('output:not(:empty)',{timeout:5000})
  const snap=async name=>{
    const data=await page.locator('canvas').evaluate(c=>c.toDataURL())
    await writeFile('evidence/track-'+i+'-'+name+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
  await snap('compare')
  await page.click('[data-view=top]')
  await snap('top')
  await page.click('[data-view=front]')
  await page.click('#blind')
  await snap('blind')
  await page.click('#finish')
  assert.match(await page.innerText('#phase'),/S0 Missed/)
  await page.goto('about:blank')
  await page.addScriptTag({content:checks[0].output[0].code})
  try{console.log(i,await page.evaluate(i=>window.visibility.checkVisibility(true,i-1),i))}
  catch(e){console.error(i,e.message);process.exitCode=1}
  await page.close()
 }
}finally{await browser.close()}
