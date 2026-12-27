import {laboratory} from '../tools/browser.mjs'
await laboratory(async p=>{
 await p.unroute('**/*')
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(new URL('index.html',import.meta.url).href)
 const {writeFileSync}=await import('node:fs')
 for(const [i,n,z,b] of [[0,3,false,false],[1,3,true,false],[2,3,true,true],[3,2,true,false]]){
 const data=await p.evaluate(([n,z,b])=>{const j=OvenReview.trial(n,1,0);return OvenReview.draw(j,j.gold,b,z,800).toDataURL().split(',')[1]},[n,z,b])
 writeFileSync('/tmp/oview'+i+'.png',Buffer.from(data,'base64'))
 }
})
