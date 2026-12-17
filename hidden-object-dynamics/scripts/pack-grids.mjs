import {pilotSeeds} from './pilot-version.mjs'
import { chromium } from 'playwright'
import { readFile,writeFile,mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root=process.argv[2]
const browser=await chromium.launch()
await mkdir(root+'/grids/images',{recursive:true})
try{
  const page=await browser.newPage()
  const cache=new Map()
  for(const seed of pilotSeeds()) for(const view of ['front','top']){
    const manifest=JSON.parse(await readFile(root+'/inputs/'+view+'-'+seed+'.json','utf8'))
    const images=[]
    for(let i=0;i<manifest.images.length;i+=9){
      const files=manifest.images.slice(i,i+9)
      const key=files.join()
      if(!cache.has(key)){
        const frames=await Promise.all(files.map(async file=>'data:image/jpeg;base64,'+(await readFile(root+'/inputs/'+file)).toString('base64')))
        const encoded=await page.evaluate(async frames=>{
          const canvas=document.createElement('canvas')
          canvas.width=1050
          canvas.height=750
          const ctx=canvas.getContext('2d')
          ctx.imageSmoothingQuality='high'
          for(const [i,src] of frames.entries()){
            const image=new Image()
            image.src=src
            await image.decode()
            ctx.drawImage(image,i%3*350,Math.floor(i/3)*250,350,250)
          }
          return canvas.toDataURL('image/jpeg',.76).split(',')[1]
        },frames)
        const bytes=Buffer.from(encoded,'base64')
        const file='images/'+createHash('sha256').update(bytes).digest('hex')+'.jpg'
        await writeFile(root+'/grids/'+file,bytes)
        cache.set(key,file)
      }
      images.push(cache.get(key))
    }
    await writeFile(root+'/grids/'+view+'-'+seed+'.json',JSON.stringify({...manifest,images},null,2))
  }
} finally {await browser.close()}
