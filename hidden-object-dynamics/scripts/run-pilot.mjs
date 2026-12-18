import {pilotVersion,pilotSeeds,pilotModel,matchesModel} from './pilot-version.mjs'
import { request } from 'node:https'
import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'

const root=process.argv[2]
assert(root,'Expected pilot directory')
const bundle=await build({logLevel:'error',build:{write:false,lib:{entry:'src/experiment.ts',formats:['es']}}})
const {experiment,pilotRun,pilotSettings,predictionInput,targetSpeed,predictionPrompt}=await import('data:text/javascript;base64,'+Buffer.from(bundle[0].output[0].code).toString('base64'))
const {apiBase}=experiment
const model=pilotModel(experiment.model)
const version=pilotVersion(process.argv.slice(3))
const settings=pilotSettings(version)
const key=execFileSync('python3',['-c',`
import sys,tomllib,urllib.parse
with open(sys.argv[1],'rb') as f: p=tomllib.load(f)['model_providers']['OpenAI']
a,b=[urllib.parse.urlsplit(x) for x in (p['base_url'],sys.argv[2])]
assert a.scheme==b.scheme=='https' and a.netloc==b.netloc=='home.conc.tech:9999'
assert p['wire_api']=='responses'
token=p['experimental_bearer_token'].strip()
assert token and len(token.splitlines())==1
sys.stdout.write(token)
`,homedir()+'/.codex/config.toml',apiBase],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const load=async path=>JSON.parse(await readFile(path,'utf8'))
const save=(path,obj)=>writeFile(path,JSON.stringify(obj,null,2)+'\n')
async function trial(view,seed){
  const id=view+'-'+seed
  const manifest=await load(root+'/grids/'+id+'.json')
  assert.equal(manifest.version??(manifest.extended?2:1),version)
  const run=pilotRun(seed,version)
  const frames=predictionInput(seed,view,()=>'',settings.intervalSeconds*experiment.tickRate,version).content.length-1
  assert.equal(manifest.frames??135,frames)
  assert.equal(manifest.images.length,Math.ceil(frames/9))
  assert.equal(manifest.prompt,predictionPrompt)
  assert.equal(manifest.seed,seed)
  assert.equal(manifest.view,view)
  assert.ok(!/[^\x00-\x7F]/.test(predictionPrompt))
  const content=[{type:'input_text',text:'Read each 3 by 3 grid from left to right, then top to bottom. '+predictionPrompt}]
  for(const file of manifest.images){
    assert.match(file,/^images\/[0-9a-f]{64}\.jpg$/)
    const bytes=await readFile(root+'/grids/'+file)
    assert.equal(file,'images/'+sha(bytes)+'.jpg')
    content.push({type:'input_image',image_url:'data:image/jpeg;base64,'+bytes.toString('base64')})
  }
  const bodyFor=name=>JSON.stringify({model:name,store:false,stream:true,input:[{role:'user',content}]})
  const body=bodyFor(model)
  if(process.env.PILOT_REFERENCE){
    const original=await load(process.env.PILOT_REFERENCE+'/'+id+'.json')
    assert.equal(original.sha256,sha(bodyFor(experiment.model)),'Reference input mismatch')
  }
  const path=root+'/'+id+'.json'
  const previous=await load(path).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(previous){
    assert.equal(previous.sha256,sha(body))
    return previous
  }
  const start=Date.now()
  console.log('Sending',id,manifest.images.length,'grids',body.length,'bytes')
  // Use one HTTP/1.1 connection per trial. Node fetch enforces a separate
  // five-minute HTTP/2 headers timeout even with a longer abort signal.
  const raw=await new Promise((resolve,reject)=>{
    const req=request(apiBase+'/v1/responses',{method:'POST',agent:false,
      signal:AbortSignal.timeout(1200000),headers:{'Content-Type':'application/json',
        'Content-Length':Buffer.byteLength(body),Authorization:'Bearer '+key}},res=>{
      console.log(id,'HTTP',res.statusCode,Date.now()-start)
      let data=''
      res.setEncoding('utf8')
      res.on('data',part=>{data+=part})
      res.on('error',reject)
      res.on('end',()=>{
        const safe=data.replaceAll(key,'[REDACTED]')
        if(res.statusCode!==200) reject(Error('HTTP '+res.statusCode+' '+safe.slice(0,200)))
        else resolve(safe)
      })
    })
    req.on('error',reject)
    req.end(body)
  })
  let result
  if(raw.trimStart().startsWith('{')) result=JSON.parse(raw)
  else for(const line of raw.split(/\r?\n/)){
    if(!line.startsWith('data:')||line.includes('[DONE]')) continue
    const event=JSON.parse(line.slice(5))
    if(event.type==='response.completed') result=event.response
    if(event.type==='response.failed'||event.type==='error')throw Error(event.code||event.response?.error?.code||event.type)
  }
  assert.equal(result?.status,'completed')
  assert.ok(matchesModel(result.model,model),'Unexpected model')
  const text=result.output.filter(o=>o.role==='assistant').flatMap(o=>o.content).filter(p=>p.type==='output_text').map(p=>p.text).join('').trim()
  const truth='S'+run.slot
  const row={view,seed,model:result.model,responseId:result.id,sha256:sha(body),images:manifest.images.length,frames,scenario:settings.scenario,
    elapsedMs:Date.now()-start,usage:result.usage,text,valid:/^S[0-3]$/.test(text),truth,correct:text===truth,speed:targetSpeed(seed)}
  await save(path,row)
  console.log(id,text,truth,row.correct)
  return row
}
const only=process.argv.slice(3).find(arg=>!arg.startsWith('--'))
if(only){
  assert.match(only,/^(front|top)-[0-9]+$/)
  const [view,seed]=only.split('-')
  assert.ok(pilotSeeds().includes(Number(seed)))
  await trial(view,Number(seed))
  process.exit(0)
}
const rows=[]
for(const seed of pilotSeeds()){
  const pair=await Promise.allSettled(experiment.views.map(view=>trial(view,seed)))
  for(const item of pair){
    if(item.status==='fulfilled') rows.push(item.value)
    else console.error(item.reason.message)
  }
  if(rows.length===0) throw Error('No completed responses')

}
assert.equal(rows.length,pilotSeeds().length*experiment.views.length)
await save(root+'/summary.json',{apiBase,model,prompt:'Read each 3 by 3 grid from left to right, then top to bottom. '+predictionPrompt,...settings,
  scores:Object.fromEntries(experiment.views.map(view=>[view,rows.filter(r=>r.view===view&&r.correct).length])),rows})
