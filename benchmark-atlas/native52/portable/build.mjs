import fs from 'node:fs'
import {bundle} from '../bundle.mjs'
process.chdir(new URL('..',import.meta.url).pathname)
const js=await bundle(true)
if(/data:image\/[a-z]+;base64,[a-zA-Z0-9+/]{400}/.test(js))throw Error('Embedded image')
fs.writeFileSync('portable/scene.js',js)
