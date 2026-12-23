import {bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=new URL('gallery-template.html',import.meta.url),js=await bundle('../batches/04/app.js','Batch04')
writeFileSync(new URL('gallery.html',src),readFileSync(src,'utf8').replace('<!-- APP -->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
