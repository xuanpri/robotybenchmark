import {bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=new URL('gallery-template.html',import.meta.url),js=await bundle('../batches/kitchen-v3/app.js','Batch04')
const font=readFileSync(new URL('ui-zh.otf',src)).toString('base64')
const style='<style>@font-face{font-family:AtlasHan;src:url(data:font/otf;base64,'+font+')}body{font-family:system-ui,AtlasHan,sans-serif}</style>'
writeFileSync(new URL('gallery.html',src),readFileSync(src,'utf8').replace('<!-- APP -->',()=>style+'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
