import {chromium} from '../hidden-object-dynamics/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(3000)
  page.on('pageerror', error => {throw error})
  await page.goto(new URL('./preview.html',import.meta.url).href)
  for (const [i, answers] of [['0',[false,true]],['1',[true,false]],['2',[false,true]]]) {
    await page.selectOption('#scene',i)
    for (const answer of answers) {
      assert.ok(await page.isDisabled('#yes'))
      await page.click('#cut')
      assert.match(await page.innerText('#act'),/不可见/)
      assert.equal(await page.innerText('#result'),'')
      const max = await page.getAttribute('#slider','max')
      assert.equal(max,await page.inputValue('#slider'))
      const step = await page.innerText('#step')
      await page.click('#global')
      assert.equal(await page.innerText('#step'),step)
      assert.ok(await page.isVisible('#box'))
      assert.deepEqual(await page.locator('#frame').evaluate(async img=>{
        await img.decode()
        return [img.naturalWidth,img.naturalHeight]
      }),[[768,384],[880,880],[384,384]][i])
      await page.click('#local')
      assert.equal(await page.innerText('#step'),step)
      assert.ok(await page.isHidden('#box'))
      await page.click(answer?'#yes':'#no')
      assert.match(await page.innerText('#result'),/判断正确/)
      assert.ok(+await page.getAttribute('#slider','max') > +max)
      await page.click('#global')
      assert.match(await page.innerText('#result'),/判断正确/)
      await page.click('#local')
      await page.locator('#slider').press('End')
      assert.match(await page.innerText('#act'),/目标可见/)
      const side = [288,400,144][i]
      assert.deepEqual(await page.locator('#map img').evaluate(async img=>{
        await img.decode()
        return [img.naturalWidth,img.naturalHeight]
      }),[side,side])
      await page.click('#variant')
    }
  }
  console.log('6 probes passed')
} finally {await browser.close()}
