'use strict'
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path')
const {chromium}=require('./playwright-core')
const js=fs.readFileSync('scene.js','utf8'),versions=require('./release.json')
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
  for(let j=0;j<5;j++){
   if(!j||versions[id]!=='before'){
    await page.reload();await page.addScriptTag({content:js});await page.evaluate(id=>Trial.init(id),id)
   }
   for(const n of [3,2]){
    const batch=Object.entries(groups).filter(([key])=>key[1]==n).flatMap(([g,a])=>a.map(w=>({...w,g})))
    const rows=await page.evaluate(([batch,j])=>Trial.series(batch,j),[batch,j])
    if(n===3&&versions[id]!=='before')await page.evaluate(([batch,j])=>{Trial.probes(batch,j)},[batch,j])
    if(rows.length!==18)throw Error(id+' incomplete batch')
    for(const r of rows){
     if(!r.pose||!r.restore||!r.staticOK||Math.min(...r.visible)<12||r.visible.reduce((a,b)=>a+b,0)<32)
       throw Error('渲染检查失败 '+[id,r.g,r.i,j])
     const dir=path.join('frames',id,r.g,String(r.i)),file=path.join(dir,j+'.png')
     fs.mkdirSync(dir,{recursive:true})
     fs.writeFileSync(file+'.tmp',Buffer.from(r.png,'base64'));fs.renameSync(file+'.tmp',file)
    }
   }
  }
  console.log(id+' · 180 帧生成完成')
 }finally{await page.close()}
}
async function main(){
 const browser=await start()
 try{
  console.log('Chromium '+browser.version())
  const queue=[...ids]
  async function worker(){while(queue.length)await render(browser,queue.shift())}
  await Promise.all(Array.from({length:Math.min(4,queue.length)},worker))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
