import {laboratory,bundle} from '../../../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const jobs=JSON.parse(readFileSync('design.json')),js=await bundle('../trials/oven/observe01/scene.js','O')
await laboratory(async p=>{
 await p.addScriptTag({content:js})
 for(let i=0;i<jobs.length;i+=6){
 const batch=jobs.slice(i,i+6),frames=await p.evaluate(b=>O.capture(b),batch)
 for(const [k,j] of batch.entries()){
 const d='frames/'+j.chain+'-'+j.round
 mkdirSync(d,{recursive:true})
 const {finish,pics}=frames[k]
 assert(Math.abs(Math.min(...finish)-j.gold)<1e-8)
 assert.equal(finish[0]<finish[1]?'LEFT':'RIGHT',j.truth)
 assert.equal(new Set(pics).size,6)
 pics.forEach((f,n)=>writeFileSync(d+'/'+n+'.png',Buffer.from(f,'base64')))
 const b=frames[batch.findIndex(o=>o.pair===j.pair&&o.truth!==j.truth)]
 for(const n of [0,3])assert.equal(pics[n]===b.pics[n],true)
 for(const n of [1,2])assert.notEqual(pics[n]===b.pics[n],true)
 }
 console.log('round',batch[0].round)
 }
})
