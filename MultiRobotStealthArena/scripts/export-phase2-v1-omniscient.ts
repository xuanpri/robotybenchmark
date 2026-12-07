/** Export every Phase 2.1 Omniscient run without touching model wires or rerunning GPT. */
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {build} from 'esbuild'
import {loadRuns,save} from '../src/discrete/blind/experiment'

const root='src/discrete/artifacts/phase2-v1'
const require=createRequire(import.meta.url)
const runtime=(name:string)=>{try{return require(name)}catch{return createRequire('/tmp/patrolworld-browser-check/package.json')(name)}}
const runs=loadRuns(root).filter(r=>r.condition==='Omniscient')
if(runs.length!==6)throw Error(`Expected six Omniscient runs, found ${runs.length}`)
const bundle=await build({entryPoints:[resolve('src/discrete/blind/capture.ts')],bundle:true,globalName:'BlindFilm',write:false,minify:true})
const puppeteer=runtime('puppeteer-core'),chromium=runtime('@sparticuz/chromium')
const browser=await puppeteer.launch({headless:true,executablePath:await chromium.executablePath(),
  args:[...chromium.args,'--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],protocolTimeout:180000})
try{
  const page=await browser.newPage();await page.setViewport({width:1920,height:1080,deviceScaleFactor:1})
  for(const run of runs){
    const dir=join(root,run.id),video=join(dir,'replay.mp4'),metadata=join(dir,'video.json')
    if(existsSync(video)&&existsSync(metadata)){console.log('cached',run.id);continue}
    mkdirSync(join(dir,'frames'),{recursive:true});await page.goto('about:blank');await page.addScriptTag({content:bundle.outputFiles[0].text})
    await page.evaluate((r:any)=>{(window as any).f=(window as any).BlindFilm.setup(r)},run)
    const encoder=spawn(process.env.VIDEO_PYTHON??'/home/jiaxuanren/miniconda3/envs/opsd/bin/python',['scripts/encode.py',video],{stdio:['pipe','inherit','inherit']}),done=once(encoder,'close')
    let frames=0
    try{
      for(let i=0;i<run.states.length;i++){
        const data=await page.evaluate((n:number)=>(window as any).f.paint(n),i)
        writeFileSync(join(dir,'frames',String(i).padStart(3,'0')+'.png'),Buffer.from(data.png,'base64'))
        const jpg=Buffer.from(data.jpg,'base64')
        for(let n=0;n<15;n++){
          const header=Buffer.alloc(8);header.writeUInt32BE(0);header.writeUInt32BE(n===0?jpg.length:0,4)
          if(!encoder.stdin.write(n===0?Buffer.concat([header,jpg]):header))await once(encoder.stdin,'drain')
          frames++
        }
      }
      encoder.stdin.end();if((await done)[0]!==0)throw Error(`Encoder failed for ${run.id}`)
      save(metadata,{frames,fps:30,width:1920,height:1080,states:run.states.length,
        renderer:'Three.js / Chromium / SwiftShader',view:'private audit truth plus exact public observation; never used for model input',
        source:'existing run.json; no model call',bulkExport:'all Phase 2.1 Omniscient phases'})
      console.log('exported',run.id,frames,'frames')
    }finally{encoder.stdin.destroy();if(encoder.exitCode===null)encoder.kill()}
  }
}finally{await browser.close()}
