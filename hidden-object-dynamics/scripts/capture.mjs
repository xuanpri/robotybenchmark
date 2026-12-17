import { build } from 'vite'
import { chromium } from 'playwright'
import { readFile,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const html=await readFile('dist/index.html','utf8')
const script=html.match(/<script [^>]*src="\/([^"]+)"><\/script>/)
const js=await readFile('dist/'+script[1],'utf8')
const extended=process.argv.includes('--v2')
const file=extended?'evidence/play-v2.html':'evidence/play.html'
await writeFile(file,html.replace('<body>',extended?'<body data-version="2">':'<body>').replace(script[0],'').replace('</html>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script></html>'))
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  await page.goto(pathToFileURL(file).href)
  await page.waitForSelector('output:not(:empty)',{timeout:5000})
  async function capture(t,name) {
    const image=await page.evaluate(t=>{
      const slider=document.querySelector('input')
      slider.value=t
      slider.dispatchEvent(new Event('input'))
      return document.querySelector('canvas').toDataURL()
    },t)
    if(name) await writeFile('evidence/'+name+'.png',Buffer.from(image.split(',')[1],'base64'))
    return image
  }
  if(extended){
    assert.equal(await page.inputValue('#speed'),'4.4')
    assert.ok(await page.isVisible('#rear'))
    await capture(126.25,'v2-comparison')
    await page.click('[data-view=top]')
    await capture(126.25,'v2-overhead')
    await page.click('[data-view=front]')
    await capture(131.83,'v2-branch')
    const hidden=await capture(132.20,'v2-blind')
    for(const t of [132.28,132.47,132.62,132.73])
      assert.ok(hidden===await capture(t),'V2 exposed the last fork at '+t)
    await capture(128)
    await page.click('[data-slot="0"]')
    await page.click('#finish')
    assert.match(await page.textContent('#phase'),/S0 Caught/)
    await capture(133.65,'v2-catch')
  } else {
    await capture(43.58,'comparison')
    await capture(40.35,'early')
    await page.click('[data-view=front]')
    await capture(.36,'calibration')
    await capture(40.35,'entry')
    const hidden=await capture(43.91,'covered')
    for(const t of [43.91,44.0,44.05,44.1,44.3,44.40])
      assert.ok(hidden===await capture(t),'Final fork exposed at '+t)
    await page.click('[data-view=top]')
    const revealed=await capture(43.91,'overhead')
    assert.ok(revealed!==hidden && revealed!==await capture(44.3))
    await page.click('[data-view=front]')
    await capture(44.29)
    await page.click('[data-slot="2"]')
    await capture(45.4)
    assert.match(await page.textContent('#phase'),/Missed/)
    await capture(40)
    await page.click('[data-slot="2"]')
    await page.click('#finish')
    assert.match(await page.textContent('#result'),/Actual exit S2/)
    await capture(45.4,'catch')
    assert.match(await page.textContent('#phase'),/S2 Caught/)
    for(const [index,v] of [2,4,6,8].entries()){
      await page.locator('#speed').fill(String(v))
      const fork=Number(await page.inputValue('#time'))
      const image=await capture(fork)
      for(const delta of [.02,.18,.31,.46]){
        assert.ok(image===await capture(fork+delta),'Final fork exposed at '+index+' '+delta)
      }
      await capture(47.5)
      assert.match(await page.textContent('#phase'),new RegExp('S'+[0,2,1,3][index]+' Missed'))
    }
  }
  await page.goto('about:blank')
  page.on('console',msg=>console.log(msg.text()))
  const checks=await build({logLevel:'error',build:{write:false,lib:{entry:'scripts/check-visibility.ts',formats:['iife'],name:'visibility'}}})
  await page.addScriptTag({content:checks[0].output[0].code})
  console.log('Top samples checked:',await page.evaluate(v=>window.visibility.checkVisibility(v),extended))
} finally {
  await browser.close()
}
