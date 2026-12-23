import {laboratory,root} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
await laboratory(async(page,browser)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(readFileSync(root+'gallery.html','utf8'),{waitUntil:'load'})
 await page.locator('#clock').filter({hasText:'s /'}).waitFor()
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:root+'embodied-v2/evidence/gallery-initial.png'})
 await page.locator('#next').click();const stepped=await page.locator('#clock').textContent()
 await page.locator('#presentation').click();await page.locator('#full').hover();await page.mouse.wheel(0,35)
 await page.locator('#presentation').click();await page.locator('#mode').selectOption('manual');await page.locator('#actions button').first().click()
 await page.locator('#actions button').filter({hasText:'Walk'}).waitFor()
 await page.locator('#mode').selectOption('oracle')
 await page.locator('#level').selectOption('dock-1');await page.locator('#markers button').filter({hasText:'Commit'}).click()
 await page.screenshot({path:root+'embodied-v2/evidence/gallery-occluded.png'})
 const sizes=await page.locator('canvas').evaluateAll(c=>c.map(x=>[x.width,x.height,x.clientWidth,x.clientHeight]))
 await page.locator('#fullscreen').click();await page.waitForFunction(()=>!!document.fullscreenElement);const fullscreen=await page.evaluate(()=>Boolean(document.fullscreenElement))
 if(errors.length||!fullscreen||sizes[0].join()!==sizes[1].join()||!stepped.startsWith('0.25'))throw Error(JSON.stringify({errors,fullscreen,sizes,stepped}))
 console.log(JSON.stringify({browser,sizes,stepped,fullscreen,errors,codec:await page.evaluate(()=>MediaRecorder.isTypeSupported('video/mp4;codecs=vp9'))}))
})
