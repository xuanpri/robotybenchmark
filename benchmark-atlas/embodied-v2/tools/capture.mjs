import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {bundle,laboratory,root} from '../../tools/browser.mjs'
const out=root+'embodied-v2/evidence/',js=await bundle('../embodied-v2/playback.js','Atlas')
const digest=createHash('sha256').update(js).digest('hex')
const keys=process.argv.slice(2)
await laboratory(async(page,browser)=>{
 page.setDefaultTimeout(120000);await page.addScriptTag({content:js})
 const ids=await page.evaluate(()=>Atlas.catalog.flatMap(c=>[1,2].map(l=>[c.id,l])))
 for(const [id,l] of ids){const key=id+'-'+l,dir=out+key+'/',frames=dir+'frames/'
  if(keys.length&&!keys.includes(key))continue
  if(!keys.length&&existsSync(dir+'trajectory.json')&&JSON.parse(readFileSync(dir+'trajectory.json')).digest===digest)continue
  mkdirSync(frames,{recursive:true})
  const meta=await page.evaluate(([id,l])=>{window.live=Atlas.session(id,l);const {e}=live
   return {id,level:l,seed:e.seed,revision:2,hz:Atlas.hz,tickSeconds:e.seconds,frames:live.end()+1,phases:live.phases(),commands:e.segments,outcome:e.outcome()}
  },[id,l])
  const trace=[]
  for(let i=0;i<meta.frames;i++){
   const {image,...data}=await page.evaluate(i=>{
    const {e,s}=live,snap=e.sample(i/Atlas.hz),[a,b]=live.pair(i)
    const c=document.createElement('canvas');c.width=a.width*2;c.height=a.height;const ctx=c.getContext('2d')
    ctx.drawImage(a,0,0);ctx.drawImage(b,a.width,0)
    // Determine the observed transition through the real optical path at video cadence.
    let limitedPixels=null,fullPixels=null
    const timing=live.phases()
    if(snap.tick<=timing.commit){limitedPixels=s.evidence('limited',b);fullPixels=s.evidence('full',a)}
    return {...snap,limitedPixels,fullPixels,image:c.toDataURL('image/jpeg',.94).split(',')[1]}
   },i)
   writeFileSync(frames+String(i).padStart(4,'0')+'.jpg',Buffer.from(image,'base64'));trace.push(data)
  }
  writeFileSync(dir+'trajectory.json',JSON.stringify({...meta,browser,digest,trace},null,1)+'\n')
  await page.evaluate(()=>live.s.dispose());console.log(key,meta.frames,meta.outcome)
 }
})
