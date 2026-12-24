import {bundle} from '../../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const here=n=>new URL(n,import.meta.url)
const js=await bundle('../batches/places-v6/timeline.js','AtlasTimeline')
const font=readFileSync(here('../sets-v4/ui.otf')).toString('base64')
const app='<style>@font-face{font-family:AtlasHan;src:url(data:font/otf;base64,'+font+')}</style><script>'+js.replaceAll('</script','<\\/script')+'</script>'
writeFileSync(here('gallery.html'),readFileSync(here('../sets-v4/timeline-template.html'),'utf8').replace('<!-- APP -->',()=>app))
