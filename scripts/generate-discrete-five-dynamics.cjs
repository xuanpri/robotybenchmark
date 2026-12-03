// Render a three-round, five-panel dynamics example with the existing discrete Three.js scene.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process')
const esbuild=require('esbuild'),fallback=require('module').createRequire('/tmp/patrolworld-browser-check/package.json')
const puppeteer=fallback('puppeteer-core'),chromium=fallback('@sparticuz/chromium')
const root='src/discrete/artifacts/setting-gifs',name='discrete-five-dynamics',temp=fs.mkdtempSync(path.join(os.tmpdir(),name+'-'))
async function main(){
  fs.mkdirSync(root,{recursive:true})
  const bundle=await esbuild.build({entryPoints:['src/discrete/presentation/discrete-five-capture.ts'],bundle:true,globalName:'FiveDynamics',write:false,minify:true})
  const browser=await puppeteer.launch({headless:true,executablePath:await chromium.executablePath(),args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],protocolTimeout:180000})
  try{
    const page=await browser.newPage();await page.setViewport({width:2000,height:330,deviceScaleFactor:1});await page.addScriptTag({content:bundle.outputFiles[0].text})
    const count=await page.evaluate(()=>{window.f=FiveDynamics.setup();return window.f.count});await new Promise(r=>setTimeout(r,100))
    for(let i=0;i<count;i++){const png=await page.evaluate(i=>window.f.paint(i),i);fs.writeFileSync(path.join(temp,String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'))}
    const gif=path.join(root,name+'.gif'),py=spawnSync(process.env.VIDEO_PYTHON||'/home/jiaxuanren/miniconda3/envs/opsd/bin/python',['src/discrete/presentation/encode_gif.py',temp,gif,'120'],{stdio:'inherit'});if(py.status)throw Error('GIF encoder failed')
    fs.copyFileSync(path.join(temp,'000.png'),path.join(root,name+'-preview.png'));const bytes=fs.readFileSync(gif)
    const metadata={file:path.basename(gif),renderer:'existing src/discrete/dynamics/capture.ts Three.js scene',canvas:[2000,330],rounds:3,frames:count,durationMS:count*120,
      panels:['symmetric_loop','identical_loop','parametric_shift','pattern_shift','pure_random'],bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}
    fs.writeFileSync(path.join(root,name+'.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2))
  }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
