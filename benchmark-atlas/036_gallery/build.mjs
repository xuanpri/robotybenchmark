import fs from 'node:fs'
import {bundle} from '../tools/browser.mjs'
const js=await bundle('../036_gallery/scene.js','Room')
const data=['design.json','rows.json'].map(f=>JSON.parse(fs.readFileSync(f)))
fs.writeFileSync('gallery.html',fs.readFileSync('gallery.tpl','utf8').replace('/*BUNDLE*/',()=>js.replaceAll('</script','<\\/script')).replace('/*PAYLOAD*/',()=>JSON.stringify(data)))
const css='<style>@font-face{font-family:RoomZH;src:url(data:font/otf;base64,'+fs.readFileSync('ui.otf').toString('base64')+');unicode-range:U+3000-9FFF,U+FF00-FFEF}body,button,select,textarea{font-family:RoomZH,system-ui,sans-serif!important}</style><!--'+fs.readFileSync('FONT-LICENSE.txt','utf8')+'-->'
for(const f of ['gallery.html','review.html'])if(fs.existsSync(f)){
 const html=fs.readFileSync(f,'utf8')
 if(!html.includes('font-family:RoomZH'))fs.writeFileSync(f,html.replace('</style>',()=>'</style>'+css))
}
