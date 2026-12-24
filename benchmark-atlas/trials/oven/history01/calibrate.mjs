import {laboratory,bundle} from '../../../tools/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const js=await bundle('../trials/oven/history01/live.js','Live')
await laboratory(async p=>{
 await p.addScriptTag({content:js})
 for(const l of [1,2])for(const s of [0,1,2,3])for(const v of ['limited','full']){
  const dir='calibration/'+l+"-"+s+'-'+v;mkdirSync(dir,{recursive:true})
  let f=await p.evaluate(([s,v,l])=>Live.start(l,s,v),[s,v,l])
  for(let t=0;t<=3;t++){
   if(t)f=await p.evaluate(()=>Live.act('wait'))
   writeFileSync(dir+'/'+t+'.png',Buffer.from(f.image,'base64'))
  }
  await p.evaluate(()=>Live.dispose())
 }
})
