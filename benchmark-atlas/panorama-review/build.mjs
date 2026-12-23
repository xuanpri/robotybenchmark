import {bundle,root} from '../tools/browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const dir=root+'panorama-review/',visibility=readFileSync(process.env.ATLAS_AUDIT_OUTPUT||dir+'visibility.json','utf8')
const records=JSON.parse(visibility)
if(Object.keys(records).length!==20)throw Error('Complete the 20-level visibility audit before publishing')
for(const [key,r] of Object.entries(records)){
 if(!r.rows.length||r.rows.length!==4*r.phases.terminal+1||r.rows.some((v,i)=>v.t!==i/4))throw Error('Incomplete replay: '+key)
}
const js=await bundle('../panorama-review/ui.js','PanoramaReview')
const edition=createHash('sha256').update(js).update(visibility).digest('hex').slice(0,12)
const font=readFileSync(root+'assets/fonts/panorama-review-zh.otf').toString('base64')
const boot='<style>@font-face{font-family:ReviewHan;src:url(data:font/otf;base64,'+font+') format("opentype")}body{font-family:system-ui,ReviewHan,sans-serif}</style><script>window.reviewEdition="'+edition+'";window.visibility='+visibility+'</script><script>'+js.replaceAll('</script','<\\/script')+'</script>'
writeFileSync(root+'gallery-panorama-review.html',readFileSync(dir+'gallery.html','utf8').replace('<!-- BOOT -->',()=>boot))
