import {pilotVersion,pilotSeeds} from './pilot-version.mjs'
import { build } from 'vite'
import { chromium } from 'playwright'
import { mkdir,writeFile,rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const root = process.argv[2]
const version=pilotVersion(process.argv.slice(3))
const extended=version>1
if (!root) throw Error('Expected output directory')
await mkdir(root+'/images',{recursive:true})
const bundle = await build({logLevel:'error',build:{write:false,lib:{
  entry:'scripts/pilot-render.ts',formats:['iife'],name:'pilot'
}}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.addScriptTag({content:bundle[0].output[0].code})
  for (const seed of pilotSeeds()) for (const view of ['front','top']){
    const msg=await page.evaluate(([s,v,e])=>window.pilot.capture(s,v,e),[seed,view,version])
    const images=[]
    for(const item of msg.content.slice(1)){
      const bytes=Buffer.from(item.image_url.url.split(',')[1],'base64')
      const file='images/'+createHash('sha256').update(bytes).digest('hex')+'.jpg'
      await writeFile(root+'/'+file,bytes,{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e})
      images.push(file)
    }
    const path=root+'/'+view+'-'+seed+'.json'
    await writeFile(path+'.tmp',JSON.stringify({seed,view,extended,version,frames:images.length,prompt:msg.content[0].text,images},null,2))
    await rename(path+'.tmp',path)
    console.log(view,seed,images.length)
  }
} finally {await browser.close()}
