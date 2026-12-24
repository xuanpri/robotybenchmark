import {bundle} from '../tools/browser.mjs'
import {writeFileSync} from 'node:fs'
writeFileSync(new URL('app.bundle',import.meta.url),await bundle('../collection/app.js','Atlas'))
