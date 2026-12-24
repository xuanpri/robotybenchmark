import {laboratory,bundle} from '../../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const js=await bundle('../trials/oven/gold3/live.js','Live')
await laboratory(async page=>{
 await page.addScriptTag({content:js})
 const {png,...ref}=await page.evaluate(()=>Live.calibration())
 const worlds=await page.evaluate(()=>Live.verify())
 for(const j of JSON.parse(readFileSync('../scores.json')))assert.deepEqual(worlds.find(x=>x.l===j.l&&x.seed===j.s).wins,j.wins)
 console.log(ref,worlds.length)
 writeFileSync('gold.png',Buffer.from(png,'base64'))
 writeFileSync('checks.json',JSON.stringify({ref,worlds},null,2))
})
