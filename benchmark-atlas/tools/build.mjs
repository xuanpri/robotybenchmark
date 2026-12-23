import {createRequire} from 'node:module'
import {readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {root,bundle} from './browser.mjs'
const dep=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
const read=p=>JSON.parse(readFileSync(p)),rows=read(root+'evidence/levels.json'),legacy={}
const pilot=root+'../benchmark-stage2/evidence/pilot/accepted/'
for(const f of readdirSync(pilot).sort()){
 const b=read(pilot+f),id=b.pair.context.template
 if(b.pair.split==='dev'&&!legacy[id])legacy[id]=b
}
const visualDigest=createHash('sha256').update(await bundle('visual-level.js','Audit')).digest('hex')
for(const row of rows){
 const file=root+'evidence/levels/'+row.id+'-'+row.level+'/visual.json'
 row.headlessMembers=row.certificate??[]
 row.visualMembers=[]
 if(existsSync(file)){
  const visual=read(file)
  if(visual.source!==visualDigest)throw Error('Stale visual evidence: '+row.id+' L'+row.level)
  if(visual.status==='VISUAL_VALIDATED'&&JSON.stringify(visual.members)===JSON.stringify(row.certificate)){
   row.status=visual.status;row.visualMembers=visual.members
  }
 }
}
const certified=read(root+'evidence/calibration/dev.json').pairs
for(const b of Object.values(legacy)){
 const evidence=certified.find(row=>row.pairId===b.pair.pairId)
 if(!evidence)throw Error('Missing development camera certificate')
 b.galleryStatus=evidence.status
}
const script=(await dep('esbuild').build({entryPoints:[root+'src/gallery.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',nodePaths:[root+'../temporal-gate/node_modules'],
 plugins:[{name:'unused-node-manifest-hasher',setup(build){
  // openWorld opens a resolved episode. Offline compilation and SHA-256 are outside this entry point.
  build.onResolve({filter:/^node:crypto$/},args=>({path:args.path,external:true,sideEffects:false}))
 }}]})).outputFiles[0].text
if(script.includes('("node:crypto")'))throw Error('Node-only manifest hashing reachable from gallery')
const safe=s=>s.replaceAll('</script','<\\/script')
writeFileSync(root+'gallery-v1.html',readFileSync(root+'public/template.html','utf8').replace('assets/fonts/gallery-zh.otf',
 'data:font/otf;base64,'+readFileSync(root+'assets/fonts/gallery-zh.otf').toString('base64')).replace('<!-- APP -->',()=>'<script>window.release='+safe(JSON.stringify({rows,legacy}))+'</script><script>'+safe(script)+'</script>'))
