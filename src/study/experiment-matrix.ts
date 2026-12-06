import {existsSync,readFileSync,readdirSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const labels:Record<string,string>={
  'text-overhead':'Text + panoramic screenshot',
  'text-first-person':'Text + first-person screenshot',
  'text-only':'Text only',
  'image-overhead':'Panoramic screenshot only',
  'image-first-person':'First-person screenshot only',
}
const conditions=Object.keys(labels)

type Checkpoint={scene:number;condition:string;run:number;status:string;pause:string|null;result:string;actions:number;time:number;updatedAt:string}

export function updateExperimentMatrix(root='results/scene-variants'){
  const path=join(root,'EXPERIMENT-MATRIX.md')
  let markdown=readFileSync(path,'utf8')
  const rows:Checkpoint[]=[]
  for(const name of readdirSync(root)){
    const cp=join(root,name,'checkpoint.json')
    if(!/^scene-[1234]-/.test(name)||!existsSync(cp))continue
    try{rows.push(JSON.parse(readFileSync(cp,'utf8')))}catch{}
  }
  const cell=(scene:number,condition:string)=>{
    const found=rows.filter(row=>row.scene===scene&&row.condition===condition).sort((a,b)=>a.run-b.run)
    const completed=found.filter(row=>['acquired','not_acquired'].includes(row.status)&&row.result!=='action_budget')
    const success=completed.filter(row=>row.result==='escaped').length
    const paused=found.find(row=>row.status==='paused')
    if(completed.length===3)return `COMPLETE: 3 independent runs, ${success}/3 escaped`
    if(paused)return `PAUSED: ${completed.length}/3 complete, run ${paused.run} ${paused.pause}; resumable`
    if(found.some(row=>row.result==='action_budget'))return `RESUME QUEUED: ${completed.length}/3 complete; extending action-budget run without an action cap`
    if(found.length)return `RUNNING: ${completed.length}/3 complete; latest run ${found.at(-1)!.run}, ${found.at(-1)!.actions} actions`
    return 'NOT RUN'
  }
  for(const condition of conditions){
    const label=labels[condition]
    const pattern=new RegExp(`^(\\| ${label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')} \\|.*?\\| Off \\|.*?\\|).*?(\\|).*?(\\|)$`,'m')
    markdown=markdown.replace(pattern,(_,prefix,bar2,bar3)=>`${prefix} ${cell(2,condition)} ${bar2} ${cell(3,condition)} ${bar3}`)
  }
  const marker='## Scene 2/3/4 live run ledger'
  const ledger=[marker,'',`Updated automatically: ${new Date().toISOString()}.`,'','| Scene | Condition | Run | Status | Outcome | Actions | Simulation time | Pause |','|---:|---|---:|---|---|---:|---:|---|',
    ...rows.sort((a,b)=>a.scene-b.scene||conditions.indexOf(a.condition)-conditions.indexOf(b.condition)||a.run-b.run).map(row=>`| ${row.scene} | ${labels[row.condition]??row.condition} | ${row.run} | ${row.status} | ${row.result} | ${row.actions} | ${row.time.toFixed(2)} s | ${row.pause??'—'} |`),
    '','Successful wire responses are immutable and reused. A balance/auth pause keeps its checkpoint and failed receipt; after recharge, rerunning the batch continues the same step with a new numbered receipt.',''].join('\n')
  const at=markdown.indexOf(marker)
  markdown=(at>=0?markdown.slice(0,at):markdown.trimEnd()+'\n\n')+ledger
  const temp=path+'.partial';writeFileSync(temp,markdown);renameSync(temp,path)
}
