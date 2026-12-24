import {laboratory,bundle} from '../../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
const js=await bundle('../trials/oven/inputs.js','X')
await laboratory(async page=>{await page.addScriptTag({content:js});for(const a of [[1,0,0],[1,1,0],[2,0,0],[2,2,0],[2,0,1],[2,2,1]])for(const [key,d] of Object.entries(await page.evaluate(a=>X.get(...a),a)))writeFileSync('images/'+key+'.png',Buffer.from(d,'base64'))})
