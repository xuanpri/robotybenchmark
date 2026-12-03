// Render the already-built Layout A Three.js scene, then encode two looping GIFs.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process')
const esbuild=require('esbuild'),fallback=require('module').createRequire('/tmp/patrolworld-browser-check/package.json')
const puppeteer=fallback('puppeteer-core'),chromium=fallback('@sparticuz/chromium')
const root='src/discrete/artifacts/setting-gifs',scene=JSON.parse(fs.readFileSync('evidence/layout-transfer-1/scenes/A-N4-P1.replay.json')),route=JSON.parse(fs.readFileSync('results/layout-transfer-1/A-N0-G3-source/replay.json'))
async function main(){
 fs.mkdirSync(root,{recursive:true});const temp=fs.mkdtempSync(path.join(os.tmpdir(),'setting-gifs-'))
 const bundle=await esbuild.build({entryPoints:['src/discrete/presentation/capture.ts'],bundle:true,globalName:'SettingFilm',write:false,minify:true})
 const browser=await puppeteer.launch({headless:true,executablePath:await chromium.executablePath(),args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],protocolTimeout:180000})
 const outputs=[]
 try{for(const spec of [{name:'information-setting',fn:'information',args:[scene,route],ms:100},{name:'dynamics-setting',fn:'dynamics',args:[scene],ms:110}]){
   const dir=path.join(temp,spec.name);fs.mkdirSync(dir);const page=await browser.newPage();await page.setViewport({width:1600,height:500,deviceScaleFactor:1});await page.addScriptTag({content:bundle.outputFiles[0].text})
   const count=await page.evaluate(({fn,args})=>{window.f=SettingFilm[fn](...args);return window.f.count},{fn:spec.fn,args:spec.args});await new Promise(r=>setTimeout(r,100))
   for(let i=0;i<count;i++){const png=await page.evaluate(i=>window.f.paint(i),i);fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'))}
   const gif=path.join(root,spec.name+'.gif'),py=spawnSync(process.env.VIDEO_PYTHON||'/home/jiaxuanren/miniconda3/envs/opsd/bin/python',['src/discrete/presentation/encode_gif.py',dir,gif,String(spec.ms)],{stdio:'inherit'});if(py.status)throw Error('GIF encoder failed')
   fs.copyFileSync(path.join(dir,'000.png'),path.join(root,spec.name+'-preview.png'));const bytes=fs.readFileSync(gif);outputs.push({file:path.basename(gif),renderer:'existing src/view/render.ts ArenaRenderer',sourceScene:'A-N4-P1',frames:count,durationMS:count*spec.ms,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});await page.close()
 }}finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
 fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({canvas:[1600,500],style:'daylight, one-row panels, labels below',outputs},null,2)+'\n');console.log(JSON.stringify(outputs,null,2))
}
main().catch(e=>{console.error(e);process.exitCode=1})
