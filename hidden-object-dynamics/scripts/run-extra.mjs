import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {pilotSeeds} from './pilot-version.mjs'
import {access} from 'node:fs/promises'

const tasks=[]
for(let v=1;v<=5;v++){
  for(const seed of pilotSeeds(['--extra'])){
    for(const view of ['front','top'])tasks.push({v,id:view+'-'+seed})
  }
}
async function request({v,id}){
  const root='results/sol62-v'+v+'-extra'
  await access(root+'/grids/'+id+'.json')
  const child=spawn(process.execPath,['scripts/run-pilot.mjs',root,'--v'+v,'--extra',id],{stdio:['ignore','pipe','pipe']})
  let err=''
  child.stdout.on('data',chunk=>console.log('V'+v,chunk.toString().trim()))
  child.stderr.on('data',chunk=>err+=chunk)
  const status=await new Promise((resolve,reject)=>{
    child.on('error',reject)
    child.on('close',resolve)
  })
  if(!status)return true
  const transient=err.match(/HTTP (?:408|429|5\d\d)|AbortError|TimeoutError|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|ENOTFOUND/)
  if(!transient)throw Error('V'+v+' '+id+' '+err.slice(0,400))
  console.log('V'+v,id,transient[0])
  return false
}
let failures=0,stopped=false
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
        await delay(15000)
      }
    }catch(e){
      stopped=true
      console.error(e.message)
      process.exitCode=1
    }
  }
}
await Promise.all([worker(),worker()])
