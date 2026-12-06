import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {actions,defaults,type Config} from '../src/sim/config'
import {LearningWorld,parseChoice,settings,type PublicTurn} from '../src/learning/protocol'
import {Pause,save} from '../src/learning/dmx'
import {resumableProvider} from '../src/study/resumable-provider'
import {scene2,scene3,scene4} from '../src/study/scene-variants'
import {updateExperimentMatrix} from '../src/study/experiment-matrix'
import type {AttemptFilm,Replay} from '../src/video/replay'

type Condition='text-overhead'|'text-first-person'|'text-only'|'image-overhead'|'image-first-person'
const [sceneArg,conditionArg,runArg,outputArg]=process.argv.slice(2)
const sceneNumber=Number(sceneArg),run=Number(runArg),condition=conditionArg as Condition
if(![1,2,3,4].includes(sceneNumber)||!Number.isInteger(run)||run<1||run>8||!['text-overhead','text-first-person','text-only','image-overhead','image-first-person'].includes(condition)||!outputArg)
  throw Error('Usage: scene-variant-single.ts 1|2|3|4 CONDITION 1..8 OUTPUT_DIR')
const cfg:Config=sceneNumber===1?defaults():sceneNumber===2?scene2():sceneNumber===3?scene3():scene4()
if(sceneNumber===1){cfg.robotCount=1;cfg.patrols=cfg.patrols.slice(0,1);cfg.observation='omniscient';cfg.publishRules=false}
const dir=resolve(outputArg),wireDir=join(dir,'wire')
mkdirSync(wireDir,{recursive:true})
if(sceneNumber===3&&existsSync('results/scene-variants/STOP-SCENE-3')&&!['all',condition].includes(process.env.ALLOW_DEFERRED_SCENE3??'')){
  const deferred={scene:sceneNumber,condition,run,status:'paused',pause:'deferred_by_user',result:'deferred',actions:0,time:0,waits:0,updatedAt:new Date().toISOString()}
  save(join(dir,'checkpoint.json'),deferred)
  updateExperimentMatrix()
  console.log(JSON.stringify(deferred,null,2))
  process.exit(0)
}
const known=condition.startsWith('text-'),withImage=condition!=='text-only',firstPerson=condition.endsWith('first-person')
const world=new LearningWorld(),legal=settings({durations:[.2,.5,1]})
world.reset(1,cfg)
const turns:PublicTurn[]=[],film:AttemptFilm={id:`scene-${sceneNumber}-${condition}-run-${run}`,stage:`Scene ${sceneNumber} / ${condition} / independent run ${run}`,attempt:1,seed:1,config:cfg,hp:100,after:100,result:'active',frames:[world.sample()],decisions:[]}
const ask=resumableProvider(wireDir)
const system=known?`You control a player in a real-time 3D stealth arena. Reach the green exit safely while avoiding robot contact and every wall-clipped red vision region. Coordinates [x,z] are meters; east increases x and south increases z. Movement is cardinal at 2.5 m/s. The simulation clock stops while you decide, then robots evolve while your selected 0.2, 0.5, or 1 second action executes. You receive the complete current robot state and patrol rules in text. Return only {"action":"MOVE_NORTH|MOVE_SOUTH|MOVE_WEST|MOVE_EAST|WAIT","duration":0.2|0.5|1,"reason":"short English reason"}.`:
`You control the teal player shown in the current image. Reach the green exit safely. Avoid contact with every patrol robot and never enter a red patrol vision region. The image is the only source of current scene information. No map geometry, robot position, heading, route, speed, timing, phase, or motion rule is provided in text. Movement is cardinal at 2.5 m/s. The simulation clock stops while you decide, then robots evolve while your selected 0.2, 0.5, or 1 second action executes. Return only {"action":"MOVE_NORTH|MOVE_SOUTH|MOVE_WEST|MOVE_EAST|WAIT","duration":0.2|0.5|1,"reason":"short English reason"}.`

const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
function publicHistory(){return turns.map(t=>({action:t.choice!.action,duration:t.choice!.duration,reason:t.choice!.reason,feedback:t.feedback}))}
function knownPayload(){
  return {map:cfg.room,goal:cfg.room.exit,current:world.sample().full,patrol_rules:cfg.patrols.map(({id,nodes,speed,pause,turn,phase})=>({id,nodes,speed,pause,turn,phase})),vision:{range_m:cfg.visionRange,degrees:cfg.visionDegrees},remaining:{actions:turns.length<60?60-turns.length:'unlimited',simulation_time:cfg.maxTime-world.observe().time},legal_actions:actions,durations:[.2,.5,1],history:turns}
}
function imageOnlyPayload(){return {objective:'Reach the green exit without touching a patrol or entering a red vision region.',remaining:{actions:turns.length<60?60-turns.length:'unlimited',simulation_time:cfg.maxTime-world.observe().time},legal_actions:actions,durations:[.2,.5,1],action_history:publicHistory()}}
function writeStable(path:string,data:string){
  if(existsSync(path)){if(hash(readFileSync(path,'utf8'))!==hash(data))throw new Pause('resume_artifact_mismatch');return}
  writeFileSync(path,data,{flag:'wx'})
}
async function screenshot(index:number){
  const stem=join(dir,'decision-'+index),input=stem+'.render-input.json',image=stem+'.png'
  const data=JSON.stringify({frame:world.sample().full,room:cfg.room,screenshotOptions:{cones:true,omniscient:true,firstPerson}})
  writeStable(input,data)
  if(!existsSync(image)){
    const proc=spawnSync(process.execPath,['scripts/decision-screenshot.cjs',input,image],{stdio:'inherit'})
    if(proc.status!==0)throw new Pause('screenshot_failed')
  }
  return 'data:image/png;base64,'+readFileSync(image).toString('base64')
}
async function messages(step:number){
  const payload=known?knownPayload():imageOnlyPayload(),text=JSON.stringify(payload)
  if(!withImage)return [{role:'system' as const,content:system},{role:'user' as const,content:text}]
  const url=await screenshot(step)
  return [{role:'system' as const,content:system},{role:'user' as const,content:[{type:'text' as const,text},{type:'image_url' as const,image_url:{url}}]}]
}
function checkpoint(status:string,pause:string|null=null){
  const data={scene:sceneNumber,condition,run,status,pause,result:film.result,actions:turns.length,time:world.observe().time,waits:turns.filter(t=>t.choice?.action==='WAIT').length,updatedAt:new Date().toISOString()}
  save(join(dir,'checkpoint.json'),data)
  updateExperimentMatrix()
  return data
}
writeStable(join(dir,'input-config.json'),JSON.stringify({scene:sceneNumber,condition,run,seed:1,noMemory:true,model:'gpt-5.6-sol',config:cfg},null,2)+'\n')
let status='running',pause:string|null=null
try{
  while(world.observe().outcome==='active'){
    const before=world.sample().full,reply=await ask('act-'+(turns.length+1),await messages(turns.length+1))
    let choice;try{choice=parseChoice(reply.content,legal)}catch{throw new Pause('invalid_action')}
    const after=world.step(choice,()=>film.frames.push(world.sample()))
    turns.push({before,choice,after:world.sample().full,feedback:after.outcome})
    film.decisions.push({action:choice.action,start:before.time,end:after.time,latency:reply.latency,reason:choice.reason})
    film.result=after.outcome
    checkpoint(after.outcome==='active'?'running':after.outcome==='escaped'?'acquired':'not_acquired')
  }
  if(film.result==='active')film.result=world.observe().outcome
  status=film.result==='escaped'?'acquired':'not_acquired'
}catch(error){
  if(!(error instanceof Pause))throw error
  status='paused';pause=error.message
  if(film.result==='active')film.result='paused'
}
film.after=film.result==='escaped'?100:90
save(join(dir,'attempt-1.json'),{film,turns})
save(join(dir,'replay.json'),{version:1,agent:'gpt-5.6-sol',maxHP:100,attempts:[film]} satisfies Replay)
console.log(JSON.stringify(checkpoint(status,pause),null,2))
