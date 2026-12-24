import {bundle} from '../../tools/browser.mjs'
import {readFileSync, writeFileSync} from 'node:fs'
const file=name=>new URL(name,import.meta.url)
const js=await bundle('../batches/sets-v4/timeline.js','AtlasTimeline')
const font=readFileSync(file('ui.otf')).toString('base64')
const app='<style>@font-face{font-family:AtlasHan;src:url(data:font/otf;base64,'+font+')}</style><script>'+js.replaceAll('</script','<\\/script')+'</script>'
writeFileSync(file('review.html'),readFileSync(file('timeline-template.html'),'utf8').replace('<!-- APP -->',()=>app))
