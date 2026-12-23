import {readFileSync} from 'node:fs'
import {world,open} from '../src/tasks.js'
const path=process.argv[2]
if(!path)throw Error('Usage: npm run replay -- <level directory>/validation.json [seed] [oracle|witness]')
const report=JSON.parse(readFileSync(path)),seed=Number(process.argv[3]??report.seed),policy=process.argv[4]??'oracle'
if(report.version!==1||!['oracle','witness'].includes(policy))throw Error('Unsupported recipe version or policy')
const row=report.rows.find(r=>r.config.seed===seed)
if(!row?.[policy])throw Error('No successful saved policy for this member')
const w=world(report.id,report.level,seed)
if(JSON.stringify(w.config)!==JSON.stringify(row.config))throw Error('Resolved manifest mismatch')
const ep=open(w),[start,branch]=row[policy]
while(ep.agent.observe().tick<start)ep.agent.execute({id:'wait'})
ep.agent.execute({id:'act'+branch})
const trace=ep.inspect()
console.log(JSON.stringify(trace))
if(trace.current.outcome!=='success')process.exitCode=1
