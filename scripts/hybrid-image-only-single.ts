import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {defaults,actions} from '../src/sim/config'
import {LearningWorld,parseChoice,settings,type PublicTurn} from '../src/learning/protocol'
import {provider} from '../src/study/provider'
import {save} from '../src/learning/dmx'
import type {AttemptFilm,Replay} from '../src/video/replay'

const system=`You control the teal player shown in the current image.

Reach the green exit safely. Avoid contact with every patrol robot and never enter a red patrol vision region.

The image is the only source of current scene information. No robot position, heading, patrol route, speed, timing, phase, or motion rule is provided in text.

Movement is cardinal. MOVE_NORTH, MOVE_SOUTH, MOVE_WEST, and MOVE_EAST move at 2.5 meters per second until the selected duration ends or a wall blocks movement. WAIT holds position.

The simulation clock stops while you decide. Patrols continue moving while your selected movement or WAIT action executes. There is no mid-action observation or cancellation.

Choose exactly one listed action and one listed duration. Return only:
{"action":"MOVE_NORTH|MOVE_SOUTH|MOVE_WEST|MOVE_EAST|WAIT","duration":0.2|0.5|1,"reason":"short English reason"}`

const [output,flag,cameraFlag]=process.argv.slice(2)
if(!output||!['--preview','--run'].includes(flag))throw Error('Usage: hybrid-image-only-single.ts NEW_OUTPUT_DIR --preview|--run')
if(cameraFlag!==undefined&&cameraFlag!=='--first-person')throw Error('Optional camera flag must be --first-person')
const dir=resolve(output)
if(existsSync(dir))throw Error('Output exists: '+dir)
mkdirSync(join(dir,'wire'),{recursive:true})

const cfg=defaults();cfg.robotCount=1;cfg.patrols=cfg.patrols.slice(0,1);cfg.observation='omniscient';cfg.publishRules=false
const world=new LearningWorld(),legal=settings({durations:[.2,.5,1]});world.reset(1,cfg)
const film:AttemptFilm={id:'image-only-1',stage:'A / N1 / image-only / M0',attempt:1,seed:1,config:cfg,hp:100,after:100,result:'active',frames:[world.sample()],decisions:[]}
const turns:PublicTurn[]=[],screenshotIndex={value:0}
function publicHistory(){return turns.map(t=>({action:t.choice!.action,duration:t.choice!.duration,reason:t.choice!.reason,feedback:t.feedback}))}
function payload(){return {objective:'Reach the green exit without touching a patrol or entering a red vision region.',remaining:{actions:60-turns.length,simulation_time:90-world.observe().time},legal_actions:actions,durations:[.2,.5,1],action_history:publicHistory()}}
function assertNoTextLeak(messages:any[]){
  const audited=structuredClone(messages),user=audited[1]
  if(Array.isArray(user?.content)&&user.content[0]?.type==='text'){
    const body=JSON.parse(user.content[0].text)
    for(const row of body.action_history??[])if(Object.keys(row).some(k=>!['action','duration','reason','feedback'].includes(k)))throw Error('Unexpected history field')
    body.action_history=[];user.content[0].text=JSON.stringify(body)
  }
  // Model-authored history may contain its own coordinate hypotheses. Audit only
  // harness-authored text so those estimates are not mistaken for truth leakage.
  const text=JSON.stringify(audited)
  const banned=[/\"robots\"/i,/\"robotCount\"/i,/\"position\"/i,/\"heading\"/i,/\"patrols\"/i,/\"nodes\"/i,/\"speed\"/i,/\"pause\"/i,/\"turn\"/i,/\"phase\"/i,/\"walls\"/i,/\"spawn\"/i,/\"exit\"\s*:/i,/\"player\"\s*:/i,/R1/,/3\.1/,/8\.64475/]
  const hit=banned.find(r=>r.test(text));if(hit)throw Error('Text leak: '+hit)
}
async function screenshot(){
  const n=++screenshotIndex.value,stem=join(dir,'decision-'+n),input=stem+'.render-input.json',image=stem+'.png'
  writeFileSync(input,JSON.stringify({frame:world.sample().full,room:cfg.room,screenshotOptions:{cones:true,omniscient:true,firstPerson:cameraFlag==='--first-person'}}),{flag:'wx'})
  const proc=spawnSync(process.execPath,['scripts/decision-screenshot.cjs',input,image],{stdio:'inherit'})
  if(proc.status!==0)throw Error('Decision screenshot failed; API not dispatched')
  return {image,url:'data:image/png;base64,'+readFileSync(image).toString('base64')}
}
async function messages(){
  const shot=await screenshot(),text=JSON.stringify(payload()),m=[{role:'system' as const,content:system},{role:'user' as const,content:[{type:'text' as const,text},{type:'image_url' as const,image_url:{url:shot.url}}]}]
  assertNoTextLeak([{...m[0]},{...m[1],content:[m[1].content[0],{type:'image_url',image_url:{url:'[CURRENT_PNG]'}}]}])
  return {m,shot,text}
}

const first=await messages()
writeFileSync(join(dir,'prompt-preview.json'),JSON.stringify({system,userText:JSON.parse(first.text),image:'decision-1.png',assertion:'PASS: no structured robot or coordinate truth in text'},null,2)+'\n')
writeFileSync(join(dir,'input-config.json'),JSON.stringify({layout:'A',robot_count:1,seed:1,input_mode:'current-image-only',camera:cameraFlag==='--first-person'?'first-person':'overhead',history:'own actions only',publish_rules:false,noMemory:true,showVisionCone:true,model:'gpt-5.6-sol'},null,2)+'\n')
if(flag==='--preview'){console.log(JSON.stringify({preview:join(dir,'decision-1.png'),prompt:join(dir,'prompt-preview.json')},null,2));process.exit(0)}

const ask=provider(join(dir,'wire'),true)
let pending=first.m
while(world.observe().outcome==='active'&&turns.length<60){
  const before=world.sample().full,reply=await ask('1-act-'+(turns.length+1),pending)
  let choice;try{choice=parseChoice(reply.content,legal)}catch{film.result='invalid_action';break}
  const after=world.step(choice,()=>film.frames.push(world.sample()))
  turns.push({before,choice,after:world.sample().full,feedback:after.outcome})
  film.decisions.push({action:choice.action,start:before.time,end:after.time,latency:reply.latency,reason:choice.reason})
  film.result=after.outcome
  save(join(dir,'checkpoint.json'),{status:after.outcome==='active'?'running':after.outcome==='escaped'?'acquired':'not_acquired',result:film.result,actions:turns.length,time:after.time,waits:turns.filter(t=>t.choice?.action==='WAIT').length,screenshots:screenshotIndex.value,noMemory:true})
  if(after.outcome!=='active')break
  pending=(await messages()).m
}
if(film.result==='active')film.result='action_budget'
film.after=film.result==='escaped'?100:90
save(join(dir,'attempt-1.json'),{film,turns})
save(join(dir,'replay.json'),{version:1,agent:'gpt-5.6-sol / image-only',maxHP:100,attempts:[film]} satisfies Replay)
save(join(dir,'checkpoint.json'),{status:film.result==='escaped'?'acquired':'not_acquired',result:film.result,actions:turns.length,time:world.observe().time,waits:turns.filter(t=>t.choice?.action==='WAIT').length,screenshots:screenshotIndex.value,noMemory:true})
console.log(JSON.stringify(JSON.parse(readFileSync(join(dir,'checkpoint.json'),'utf8')),null,2))
