import {laboratory,bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const js=await bundle('../trials/oven/compare.js','Oven'),scores=JSON.parse(readFileSync('scores.json'))
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 for(const {id,l,s,k,t,wins} of scores)for(const [tag,op] of [['model',[k,t]],['valid',wins[0].split('@').map(Number)]]){
 const images=await page.evaluate(args=>Oven.examples(...args),[l,s,...op])
 images.forEach((v,i)=>writeFileSync('images/'+id+'-'+tag+'-'+i+'.png',Buffer.from(v,'base64')))
 }
})
