import {build} from 'esbuild'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const {outputFiles:[js]}=await build({entryPoints:['app.js'],bundle:true,write:false,minify:true})
const models=['LittlestTokyo','dungeon_warkarma','space_ship_hallway'].map(n=>fs.readFileSync('../upstream/three/examples/models/gltf/'+n+'.glb').toString('base64'))
const decoder=read('../node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js')
fs.writeFileSync('preview.html',read('index.html').replace('__FONT__',fs.readFileSync('labels.otf').toString('base64'))+'<!--'+read('../node_modules/three/LICENSE')+'-->'+'<script>const models='+JSON.stringify(models)+',pend='+read('control-suite.json')+',piles='+read('ravens.json')+',decoder='+JSON.stringify(decoder)+';'+js.text+'</script>')
