const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process')
const esbuild=require('esbuild'),fallback=require('module').createRequire('/tmp/patrolworld-browser-check/package.json')
const puppeteer=fallback('puppeteer-core'),chromium=fallback('@sparticuz/chromium')
const root='src/discrete/artifacts/setting-gifs/advanced-discrete'
const scenes=['complex-branching','complex-multistage','multi-dual','multi-four']
async function main(){
  fs.mkdirSync(root,{recursive:true})
  const bundle=await esbuild.build({entryPoints:['src/discrete/presentation/advanced-scenes-capture.ts'],bundle:true,globalName:'AdvancedScenes',write:false,minify:true})
  const browser=await puppeteer.launch({headless:true,executablePath:await chromium.executablePath(),args:[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],protocolTimeout:180000})
  const manifest=[]
  try{
    const page=await browser.newPage();await page.setViewport({width:960,height:600,deviceScaleFactor:1});await page.addScriptTag({content:bundle.outputFiles[0].text})
    for(const name of scenes){
      const temp=fs.mkdtempSync(path.join(os.tmpdir(),name+'-'))
      try{
        const count=await page.evaluate(name=>{document.body.replaceChildren();window.f=AdvancedScenes.setup(name);return window.f.count},name)
        for(let i=0;i<count;i++){const png=await page.evaluate(i=>window.f.paint(i),i);fs.writeFileSync(path.join(temp,String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'))}
        const gif=path.join(root,name+'.gif'),result=spawnSync(process.env.VIDEO_PYTHON||'/home/jiaxuanren/miniconda3/envs/opsd/bin/python',['src/discrete/presentation/encode_gif.py',temp,gif,'150'],{stdio:'inherit'})
        if(result.status)throw Error(`GIF encoder failed: ${name}`)
        fs.copyFileSync(path.join(temp,'000.png'),path.join(root,name+'-preview.png'))
        const bytes=fs.readFileSync(gif);manifest.push({name,file:path.basename(gif),canvas:[960,600],frames:count,durationMS:count*150,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')})
      }finally{fs.rmSync(temp,{recursive:true,force:true})}
    }
    fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({apiRequests:0,renderer:'Three.js deterministic prototype scenes',scenes:manifest},null,2)+'\n')
    console.log(JSON.stringify(manifest,null,2))
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
