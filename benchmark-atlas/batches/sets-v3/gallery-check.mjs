import {laboratory} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const base=new URL('./',import.meta.url),rows=JSON.parse(readFileSync(new URL('design.json',base)))
const ff=process.env.FFMPEG??'ffmpeg'
function encode(args,input){const r=spawnSync(ff,['-loglevel','error','-y',...args],{input,maxBuffer:64*1024*1024});if(r.status!==0)throw Error(String(r.error??r.stderr));return r.stdout}
await laboratory(async page=>{
 await page.unroute('**/*');const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('gallery.html',base).href);await page.evaluate(()=>document.fonts.ready)
 for(const row of rows){
  const id=row['设计 ID'];if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  const dir=new URL('evidence/'+id+'/',base)
  await page.selectOption('#mode','oracle');await page.selectOption('#level',id)
  await page.click('#play');await page.waitForFunction(()=>+document.querySelector('#time').value>0);await page.click('#play')
  await page.locator('#time').evaluate(el=>{el.value=3;el.dispatchEvent(new Event('input'))})
  assert.equal(await page.textContent('#clock'),'3.00 s')
  await page.screenshot({path:new URL('gallery.png',dir).pathname,fullPage:true})
  const {frames,trajectory}=await page.evaluate(()=>Atlas30.capture());assert.equal(trajectory.outcome,'success')
  writeFileSync(new URL('trajectory.json',dir),JSON.stringify(trajectory,null,1))
  const buffers=frames.map(f=>Buffer.from(f,'base64')),video=new URL('dual-view.mp4',dir).pathname
  encode(['-f','image2pipe','-c:v','mjpeg','-framerate','4','-i','-','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',video],Buffer.concat(buffers))
  const decoded=encode(['-i',video,'-f','framemd5','-']).toString();assert.equal(decoded.split('\n').filter(l=>l.startsWith('0,')).length,frames.length)
  writeFileSync(new URL('video.framemd5',dir),decoded)
  const firstTick=4*trajectory.commands.find(r=>/^(act|send|store|pick)/.test(r.a)).before.t
  const lastTick=frames.length-1
  const plate=await page.evaluate(async({frames,id,ticks})=>{
   const c=document.createElement('canvas');c.width=1024;c.height=3*352;const ctx=c.getContext('2d');ctx.fillStyle='#193d38';ctx.fillRect(0,0,c.width,c.height)
   for(const [r,k] of ticks.entries()){const im=new Image();im.src='data:image/jpeg;base64,'+frames[k];await im.decode();ctx.drawImage(im,0,r*352+32);ctx.fillStyle='white';ctx.font='17px sans-serif';ctx.fillText(id+'   /   '+k/4+' s     Full',12,r*352+22);ctx.fillText('Limited',524,r*352+22)}
   return c.toDataURL('image/jpeg',.94).split(',')[1]
  },{frames,id,ticks:[firstTick,Math.round((firstTick+lastTick)/2),lastTick]})
  writeFileSync(new URL('plate.jpg',dir),Buffer.from(plate,'base64'))
  await page.selectOption('#mode','manual')
  for(const r of trajectory.commands){
   await page.click('[data-action="'+r.a+'"]')
   await page.waitForFunction(start=>+document.querySelector('#time').value>start,r.before.t)
   await page.locator('#time').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
  }
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='success')
  console.log(id,'manual, replay, seek, screenshot, MP4 decode OK;',frames.length,'frames')
 }
 const api=await page.evaluate(()=>{
  const result=[]
  for(const eye of ['full','limited']){
   const a=Atlas30.openPolicy('10-L1',0,eye)
   const before=a.observe(),again=a.observe()
   const stable=before.data.every((v,i)=>v===again.data[i]);const invalid=a.execute('act')
   result.push([before.width,before.height,stable,invalid.accepted,a.execute('observe').accepted]);a.close()
  }
  return result
 })
 assert.deepEqual(api,[[512,320,true,false,true],[512,320,true,false,true]])
 assert.deepEqual(errors,[])
})
