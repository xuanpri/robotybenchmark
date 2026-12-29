'use strict'
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path')
const {chromium}=require('./playwright-core')
const js=fs.readFileSync('scene.js','utf8')
const ids=process.argv.slice(2)
async function start(){
 const launch=()=>chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{return await launch()}catch(e){
   if(!String(e).includes("Executable doesn't exist"))throw e
   console.log('首次安装对应版本的 Chromium Headless Shell，需要网络。')
   cp.execFileSync(process.execPath,['playwright-core/cli.js','install','--only-shell','--no-remove','chromium'],{stdio:'inherit'})
   return launch()
 }
}
async function render(browser,id){
 const groups=require('./worlds/'+id+'.json')
 const page=await browser.newPage({viewport:{width:1120,height:700}})
 try{
  await page.route('**/*',r=>r.abort())
  for(let j=0;j<5;j++)for(const n of [3,2]){
   await page.goto('about:blank')
   await page.addScriptTag({content:js})
   await page.evaluate(id=>Trial.init(id),id)
   const batch=Object.entries(groups).filter(([key])=>key[1]==n).flatMap(([g,a])=>a.map(w=>({...w,g})))
   const rows=await page.evaluate(([b,j])=>Trial.capture(b,j,true),[batch,j])
   if(rows.length!==18)throw Error(id+' incomplete batch')
   for(const r of rows)for(const eye of ['full','limited']){
    const dir=path.join('frames',id,eye,r.g,String(r.i)),file=path.join(dir,j+'.png')
    fs.mkdirSync(dir,{recursive:true})
    fs.writeFileSync(file+'.tmp',Buffer.from(eye==='full'?r.full:r.png,'base64'))
    fs.renameSync(file+'.tmp',file)
   }
  }
  console.log(id+' · 360 帧生成完成')
 }finally{await page.close()}
}
async function main(){
 const first=await start(),queue=[...ids]
 console.log('Chromium '+first.version())
 const count=Number(process.env.ATLAS_WORKERS||3)
 if(!Number.isInteger(count)||count<1||count>24)throw Error('ATLAS_WORKERS must be 1..24')
 async function worker(i){
  const browser=i===0?first:await start()
  try{while(queue.length)await render(browser,queue.shift())}
  finally{await browser.close()}
 }
 await Promise.all(Array.from({length:Math.min(count,queue.length)},(_,i)=>worker(i)))
}
main().catch(e=>{console.error(e);process.exitCode=1})
