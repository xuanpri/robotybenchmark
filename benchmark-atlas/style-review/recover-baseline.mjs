import {laboratory} from '../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
const snapshot=new URL('baseline-20261224-132842/gallery.html',import.meta.url)
const html=readFileSync(snapshot,'utf8')
const optical=readFileSync(new URL('../batches/completion/optics.js',import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace('export function inspect','function inspect')
const instrumented=html.replace('return __toCommonJS(app_exports);','window.archivedRig={device,rig,replay,session};return __toCommonJS(app_exports);')
if(html===instrumented)throw Error('Snapshot entry point missing')
await laboratory(async page=>{
 await page.route('https://atlas.test/baseline',r=>r.fulfill({contentType:'text/html',body:instrumented}))
 await page.goto('https://atlas.test/baseline')
 await page.addScriptTag({content:'(()=>{const {device,rig,replay,session}=window.archivedRig;'+optical+';window.baselineFrames=inspect})()'})
 for(const site of process.argv.slice(2))for(const grade of ['L1','L2']){
  const id=site+'-'+grade,folder=new URL(site+'/before/development/'+id+'/',import.meta.url)
  if(existsSync(new URL('check.json',folder)))continue
  const {data,pictures,thumb}=await page.evaluate(id=>window.baselineFrames(id),id)
  if(!data.pass)throw Error('Archived replay failed '+id)
  const oldCover=(await page.locator('.card[href="#'+id+'"] img').getAttribute('src')).split(',')[1]
  mkdirSync(new URL('frames/',folder),{recursive:true})
  writeFileSync(new URL('check.json',folder),JSON.stringify(data))
  for(const [k,img] of Object.entries(pictures))writeFileSync(new URL('frames/'+k+'.webp',folder),Buffer.from(img,'base64'))
  writeFileSync(new URL('frames/thumb.webp',folder),Buffer.from(oldCover,'base64'))
  writeFileSync(new URL('provenance.json',folder),JSON.stringify({id,source:'baseline-20261224-132842/gallery.html',measurements:'re-rendered from archived renderer',thumbnail:'copied from archived card',rerenderedCoverEqualsArchive:oldCover===thumb}))
  console.log(id,'offline baseline',oldCover===thumb)
 }
})
