import {bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const js=await bundle('../batches/sets-v3/app.js','Atlas30'),base=new URL('./',import.meta.url)
const font=readFileSync(new URL('ui.otf',base)).toString('base64')
const packed='<style>@font-face{font-family:AtlasHan;src:url(data:font/otf;base64,'+font+')}</style><script>'+js.replaceAll('</script','<\\/script')+'</script>'
writeFileSync(new URL('gallery.html',base),readFileSync(new URL('gallery-template.html',base),'utf8').replace('<!-- APP -->',()=>packed))
await import('./timeline-build.mjs')
