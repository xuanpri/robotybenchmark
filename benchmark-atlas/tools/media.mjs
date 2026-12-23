import {bundle,laboratory,root} from './browser.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {homedir} from 'node:os'
const code=await bundle('media.js','Atlas'),items=JSON.parse(readFileSync(root+'evidence/levels.json'))
const ffmpeg=process.env.FFMPEG??homedir()+'/.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux'
await laboratory(async(page)=>{
 await page.addScriptTag({content:code})
 for(const item of items){
  const {id,level,seed}=item,dir=root+'evidence/levels/'+id+'-'+level+'/'
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  const pics=await page.evaluate(({id,level,seed})=>{
   const s=Atlas.cameraSession(id,level,seed),t=Math.max(0,s.cutoff-2)
   const imgs=[s.img(t,'full','image/png'),s.img(s.cutoff,'limited','image/jpeg')]
   s.close();return imgs.map(x=>x.split(',')[1])
  },item)
  for(const [i,img] of pics.entries())writeFileSync(dir+(i?'limited.jpg':'cover.png'),Buffer.from(img,'base64'))
  const end=await page.evaluate(({id,level,seed})=>{window.playback=Atlas.movie(id,level,seed);return playback.end},item)
  const fps=id==='fire'?1:2
  const enc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-c:v','libvpx-vp9','-b:v','750k','-threads','2','-pix_fmt','yuv420p',dir+'oracle.webm'],{stdio:['pipe','ignore','inherit']})
  const exit=once(enc,'exit')
  try{
   for(let t=0;t<=end;t++){
    const jpg=await page.evaluate(t=>playback.frame(t),t)
    if(!enc.stdin.write(Buffer.from(jpg,'base64')))await once(enc.stdin,'drain')
   }
  }finally{enc.stdin.end();await page.evaluate(()=>playback.close())}
  const [status]=await exit;if(status)throw Error('Encoder failed '+status)
  console.log(id,level,end+1,'frames')
 }
})
