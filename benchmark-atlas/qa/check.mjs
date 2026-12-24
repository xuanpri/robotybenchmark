import {laboratory} from '../tools/browser.mjs'
await laboratory(async page=>{
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.unroute('**/*')
 await page.goto(new URL('验收报告.html',import.meta.url).href)
 for(const id of ['01-L1','02-L2','04-L1','08-L2','41-L2','52-L2']){
 await page.selectOption('#sel',id)
 for(const index of [0,1,8,9]){
 if(index>=await page.locator("#path option").count())continue
 await page.selectOption('#path',{index})
 console.log(id,index,await page.evaluate(()=>{bar.value=bar.max;bar.oninput();return ['full','limited'].map(n=>document.getElementById(n).toDataURL().length)}))
 if(errors.length)throw Error(errors[0])
 }}
})
