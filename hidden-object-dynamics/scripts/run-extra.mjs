import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {pilotSeeds} from './pilot-version.mjs'
import {access} from 'node:fs/promises'

const astra63=process.argv.includes('--astra63')
const astra=astra63||process.argv.includes('--astra')
const flags=astra?[]:['--extra']
const tasks=[]
for(const v of astra?[2,3]:[1,2,3,4,5]){
  for(const seed of pilotSeeds(flags)){
    for(const view of ['front','top'])tasks.push({v,id:view+'-'+seed})
  }
}
async function request({v,id}){
  const root=astra?'results/astra'+(astra63?'63':'62')+'-v'+v:'results/sol62-v'+v+'-extra'
  const env=astra?{...process.env,PILOT_MODEL:astra63?'gpt-6.3-astra':'gpt-6.2-astra',PILOT_REFERENCE:'results/sol62-v'+v+'-half-second'}:process.env
  await access(root+'/grids/'+id+'.json')
  const child=spawn(process.execPath,['scripts/run-pilot.mjs',root,'--v'+v,...flags,id],{env,stdio:['ignore','pipe','pipe']})
  let err=''
  child.stdout.on('data',chunk=>console.log('V'+v,chunk.toString().trim()))
  child.stderr.on('data',chunk=>err+=chunk)
  const status=await new Promise((resolve,reject)=>{
    child.on('error',reject)
    child.on('close',resolve)
  })
  if(!status)return true
  const transient=err.match(/HTTP (?:408|429|5\d\d)|upstream_error|gateway_concurrency_limit|AbortError|TimeoutError|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|ENOTFOUND/)
  if(!transient)throw Error('V'+v+' '+id+' '+err.slice(0,400))
  console.log('V'+v,id,transient[0])
  return false
}
let failures=0,stopped=false
const workers=astra||process.argv.includes('--serial')?1:2
async function worker(){
  while(!stopped&&tasks.length){
    const task=tasks.shift()
    try{
      if(await request(task)){
        failures=0
        console.log('Verified V'+task.v,task.id)
      }else{
        tasks.push(task)
        if(++failures>=6)throw Error('Repeated service failures. Resume after checking the API.')
        await delay(astra?Math.min(180000,30000*failures):15000)
      }
    }catch(e){
      stopped=true
      console.error(e.message)
      process.exitCode=1
    }
  }
}
await Promise.all(Array.from({length:workers},worker))
