import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {root,bundle} from '../../tools/browser.mjs'
export async function build(){
 if(!existsSync(root+'gallery-v1.html'))throw Error('Missing archived Gallery. Run npm run build:v1.')
 const base=root+'embodied-v2/evidence/',onsets={}
 for(const key of readdirSync(base).filter(k=>/-[12]$/.test(k))){
  if(!existsSync(base+key+'/trajectory.json'))continue
  const t=JSON.parse(readFileSync(base+key+'/trajectory.json')),pre=t.trace.filter(f=>f.tick<=t.phases.commit)
  if(pre.every(f=>f.limitedPixels!==null)&&pre[0].limitedPixels>0&&pre.at(-1).limitedPixels===0)onsets[key]=pre.findLast(f=>f.limitedPixels>0).tick+1/t.hz
 }
 const js=await bundle('../embodied-v2/ui.js','ObservationAtlas')
 const html=readFileSync(root+'embodied-v2/template.html','utf8').replace('/* FONT */',()=>"@font-face{font-family:Atlas;src:url(data:font/otf;base64,"+readFileSync(root+'assets/fonts/gallery-zh.otf').toString('base64')+")}body,button,select{font-family:system-ui,Atlas,sans-serif}").replace('<!-- APP -->',()=>'<script>window.levelOnsets='+JSON.stringify(onsets)+'</script><script>'+js.replaceAll('</script','<\\/script')+'</script>')
 writeFileSync(root+'gallery.html',html)
}
if(import.meta.url===new URL(process.argv[1],'file:').href)await build()
