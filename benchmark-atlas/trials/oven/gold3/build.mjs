import {readFileSync,writeFileSync} from 'node:fs'
const base=readFileSync('../../../embodied-v2/episode.js','utf8').split('export function oracle')[0]
if(!base.includes("tick===1?['prepare']"))throw Error('runner changed')
writeFileSync('episode.js',base.replace("tick===1?['prepare']","tick===3?['prepare']").replace("const w=world","if(id!=='oven')throw Error('01 only');const w=world").replace("'../src/tasks'","'../../../src/tasks'").replace("'../../benchmark-stage1","'../../../../benchmark-stage1").replace("'./routes'","'../../../embodied-v2/routes'"))
