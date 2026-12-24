import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
const dep=createRequire(new URL('../../../temporal-gate/package.json',import.meta.url))
const work=fileURLToPath(new URL('../../../',import.meta.url)),temp=process.argv[2]
const override=new Set(['inventory.json','published.json'])
const result=await dep('esbuild').build({entryPoints:[join(work,'benchmark-atlas/collection/app.js')],bundle:true,format:'iife',globalName:'Atlas',target:'es2022',write:false,nodePaths:[join(work,'temporal-gate/node_modules')],plugins:[{name:'preview-registry',setup(build){
 build.onLoad({filter:/\/(inventory|published)\.json$/},args=>{const name=args.path.split('/').pop();if(override.has(name))return {contents:readFileSync(join(temp,name),'utf8'),loader:'json'}})
}}]})
writeFileSync(join(temp,'app.bundle'),result.outputFiles[0].text)
