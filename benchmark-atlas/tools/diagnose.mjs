import {bundle,laboratory,root} from './browser.mjs'
import {writeFileSync} from 'node:fs'
const code=await bundle('gate-camera.js','G')
await laboratory(async page=>{
  await page.addScriptTag({content:code})
  const data=await page.evaluate(()=>{
    const r=G.gpu(960,540),lab=G.gateLab(r),report=lab.diagnostics(),screens={}
    for(const [name,mode,closed] of [['original','before',false],['clear','limited',false],['shield','limited',true],['full','full',true]]){
      lab.set(.4,closed);lab.draw(mode);screens[name]=r.domElement.toDataURL().split(',')[1]
    }
    return {report,screens}
  })
  for(const [name,img] of Object.entries(data.screens))writeFileSync(root+'evidence/calibration/gate-'+name+'.png',Buffer.from(img,'base64'))
  writeFileSync(root+'evidence/calibration/gate-probes.json',JSON.stringify(data.report,null,2))
  console.log(data.report)
})
