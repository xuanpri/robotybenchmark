import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const dir=new URL('./',import.meta.url)
export const read=p=>JSON.parse(readFileSync(new URL(p,dir)))
const doc=readFileSync(new URL('QA-PIPELINE.md',dir),'utf8')
export const config=JSON.parse(doc.split('```json\n').at(-1).split('\n```')[0])
export const version=createHash('sha256').update(doc).digest('hex')
export const items=read('../collection/inventory.json')
if(items.length!==config.levels||new Set(items.map(x=>x.id)).size!==config.levels)throw Error('registry coverage')
