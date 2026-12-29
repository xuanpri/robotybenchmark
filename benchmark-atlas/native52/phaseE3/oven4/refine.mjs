// Subdivide uniform chart cells only where the coarse Full pixel fit cannot
// separate rates. No access to simulation parameters, truth, scores or IDs.
import fs from 'node:fs'
import {code} from './render.mjs'
import {laboratory} from '../../../tools/browser.mjs'
const tiles=new Set()
for(const {observed} of JSON.parse(fs.readFileSync('phaseE3/oven/ambiguous.json'))){
 for(const row of observed)for(const u of row.slice(1))tiles.add(Math.round(u*1000))
}
await Promise.all(Array.from(tiles,bin=>laboratory(async page=>{
 await page.addScriptTag({content:code});await page.evaluate(()=>Trial.init('01'))
 const result=await page.evaluate(bin=>Trial.calibrate(2,bin*200-150,bin*200+151,200000,true),bin)
 const d='phaseE3/oven/cal/full-fine-'+bin
 fs.writeFileSync(d+'.bin',Buffer.from(result[0].bytes,'base64'))
 fs.writeFileSync(d+'.json',JSON.stringify(result[0].idx));console.log(bin)
})))
