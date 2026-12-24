import {laboratory,bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const cert=process.argv[2]==='cert',js=await bundle('../trials/oven/'+(cert?'verify':'view')+'.js','Test')
const tasks=[]
for(const l of [1,2]){
 const dir='oven-'+l+'/',h=JSON.parse(readFileSync(dir+'headless.json'))
 if(cert)tasks.push({h,out:dir+'certification.json'})
 else for(const {seed} of h.worlds)for(let k=0;k<l;k++)tasks.push({args:[l,seed,k,h.blindCandidate.members.includes(seed)],out:dir+seed+'-'+k+'.json'})
}
await Promise.all(Array.from({length:cert?1:4},()=>laboratory(async page=>{
 await page.addScriptTag({content:js})
 while(tasks.length){
  const {h,args,out}=tasks.shift()
  if(existsSync(out))continue
  const r=await page.evaluate(({h,args})=>h?Test.verify(h):Test.scan(...args),{h,args})
  for(const [key,data] of Object.entries(r.frames||{}))writeFileSync('images/'+args.slice(0,2).join('-')+'-'+key+'.png',Buffer.from(data,'base64'))
  delete r.frames;writeFileSync(out,JSON.stringify(r));console.log(out,r.reasons??r.rows.length)
 }
})))
