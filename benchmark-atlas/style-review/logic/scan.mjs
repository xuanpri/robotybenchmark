import {laboratory,bundle} from '../../tools/browser.mjs'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
const output=process.env.OUT||'final',js=await bundle('../style-review/logic/probe.js','Check')
if(output!=='final')throw Error('The pre-edit capture is archived. Use OUT=final for current measurements.')
const args=process.argv.slice(2)
const list=JSON.parse(readFileSync('collection/inventory.json')).map(x=>x.id).filter(x=>args.length?args.includes(x.slice(0,2))||args.includes(x):!existsSync('style-review/logic/'+output+'/'+x+'.json'))
await Promise.all(Array.from({length:Math.min(list.length,+(process.env.WORKERS||5))},async()=>{
 await laboratory(async page=>{
  await page.addScriptTag({content:js})
  while(list.length){
   const id=list.shift(),start=Date.now(),base='style-review/logic/'+output+'/'+id
   try{
    const r=await page.evaluate(id=>Check.probe(id),id)
    writeFileSync(base+'.webp',Buffer.from(r.image,'base64'));delete r.image
    writeFileSync(base+'.json',JSON.stringify(r));console.log(id,r.rows.length,r.status,r.boundary,Math.round((Date.now()-start)/1000))
   }catch(e){process.exitCode=1;console.log('ERROR',id,e.message.slice(0,400))}
  }
 })
}))
