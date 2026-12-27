import {bundle} from '../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const js=await bundle('../001_gallery/main.js','OvenReview')
const font=readFileSync('review.otf').toString('base64'),license=readFileSync('FONT-LICENSE.txt','utf8')
const html=readFileSync('template.html','utf8').replace('<style>',()=>`<!-- Noto Sans CJK SC, SIL OFL 1.1
${license} -->
<style>@font-face{font-family:Review;src:url(data:font/otf;base64,${font}) format('opentype');unicode-range:U+4E00-9FFF;font-weight:100 900}body,button,select,textarea{font-family:Review,system-ui,sans-serif!important}`).replace('/*APP*/',()=>js.replaceAll('</script','<\\/script'))
for(const f of ['index.html','../001_gallery.html'])writeFileSync(f,html)
