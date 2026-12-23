import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
export const root=fileURLToPath(new URL('../',import.meta.url))
const dep=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
export async function bundle(file, name) {
  return (await dep('esbuild').build({absWorkingDir:fileURLToPath(new URL('../../',import.meta.url)),entryPoints:[root+'src/'+file],nodePaths:[root+'../temporal-gate/node_modules'],bundle:true,write:false,format:'iife',globalName:name,target:'es2022'})).outputFiles[0].text
}
export async function laboratory(script) {
  const browser=await dep('playwright').chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try {
    const page=await browser.newPage({viewport:{width:1120,height:700}})
    await page.route('**/*',route=>route.request().url()==='https://atlas.test/'?route.fulfill({contentType:'text/html',body:'<body style="margin:0"><main></main></body>'}):route.abort())
    await page.goto('https://atlas.test/')
    return await script(page,browser.version())
  } finally { await browser.close() }
}
