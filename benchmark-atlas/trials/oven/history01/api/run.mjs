import {laboratory,bundle} from '../../../../tools/browser.mjs'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
const exec=promisify(execFile),js=await bundle('../trials/oven/history01/live.js','Live')
const sha=a=>createHash('sha256').update(a).digest('hex')
const save=(f,v)=>writeFileSync(f,JSON.stringify(v,null,1))
const jobs=[];for(let s=0;s<8;s++)for(const l of [1,2])for(const v of ['full','limited'])jobs.push({id:[l,s,v].join('-'),l,s,v})
if(process.env.ONLY)jobs.splice(0,jobs.length,...jobs.filter(j=>process.env.ONLY.split(",").includes(j.id)))
const label={wait:'等待 1 秒',prepare:'走到备餐台 2 秒',route0:'领取左侧手套 1 秒',route1:'领取右侧手套 1 秒',execute0:'取左盘',execute1:'取右盘'}
async function trial(page,{id,l,s,v}){
 mkdirSync(id,{recursive:true})
 await page.reload();await page.addScriptTag({content:js})
 let state=await page.evaluate(a=>Live.start(...a),[l,s,v])
 const frames=[],turns=[]
 const goal=l===1?'左盘在取出时应刚好金黄。':'两盘加热速度不同。先选更早达到金黄的盘，在它刚好金黄时取出。左右以正对烤箱门为准。'
 const prompt='你是厨房机器人。面包持续受热，颜色从浅逐渐变深。'+goal+'过生或过焦均失败。第0至3秒为温控阶段，每秒的上色速度可能不同。观察期间上色最快的一秒反映该炉的峰值功率。从第3秒起，每盘都以各自峰值功率的40%持续受热。返回烤箱并取出固定耗时3秒，按完成时判定，最早第6秒开始取，必须在第32秒前或当秒完成。思考期间仿真暂停。每次只执行一个动作，等待后可看新画面再决定。第一张是取出时的金黄色参考，左为目标面包，右为其代表色。参考图不属于时间线。随后是按时间顺序排列的实际画面和已完成动作。'
 while(true){
  const {t,legal,status,image}=state,raw=Buffer.from(image,'base64'),file=t+'.png'
  writeFileSync(id+'/'+file,raw)
  const last=turns.at(-1)
  frames.push({file,sha:sha(raw),label:t+'秒 · '+(!last?'初始':t<=3?'观察 1 秒':label[last.action])})
  if(status!=='running')break
  let action=legal[0],request=null
  if(legal.length>1){
   const selecting=legal.includes('route0')
   const question=selecting?'现在选择要领取哪侧手套，耗时1秒，此后不能换盘。只输出 LEFT 或 RIGHT。':'当前第'+t+'秒，已经锁定'+(legal.includes('execute0')?'左':'右')+'盘。只输出 WAIT（等待1秒后再决定）或 TAKE（现在出发，3秒后取出）。'
   const f=id+'/'+t+'.request.json',o=id+'/'+t+'.response.json'
   const body={prompt,reference:{file:'../gold.png',sha:sha(readFileSync('gold.png')),label:'目标金黄色参考'},frames,question}
   if(existsSync(f))assert.deepEqual(JSON.parse(readFileSync(f)),body)
   else save(f,body)
   if(!existsSync(o)){
    if(process.env.OFFLINE)throw Error('missing response')
    let stdout;for(let i=0;i<3;i++){try{({stdout}=await exec('python3',['call.py',f]));break}catch(e){console.error(id,t,e.stderr?.slice(-90));if(i===2||!/HTTP (429|50[0234])/.test(e.stderr))throw e;await new Promise(r=>setTimeout(r,5000*(i+1)))}}
    save(o,JSON.parse(stdout))
   }
   const d=JSON.parse(readFileSync(o))
   assert.equal(d.requestHash,sha(readFileSync(f)))
   assert.equal(d.model,'gpt-6.2-sol');assert.equal(d.status,'completed')
   const again=await page.evaluate(()=>Live.read())
   assert.deepEqual(again,state)
   action=selecting?({LEFT:'route0',RIGHT:'route1'})[d.answer]:({WAIT:'wait',TAKE:legal.find(a=>a.startsWith('execute'))})[d.answer]
   request={id:d.id,answer:d.answer,seconds:d.elapsed,simBefore:t,simAfter:again.t,identical:true}
   console.log(id,t,d.answer,d.elapsed.toFixed(1))
   if(!legal.includes(action)){state.status='invalid_response';break}
  }
  state=await page.evaluate(a=>Live.act(a),action)
  turns.push({t,legal,action,end:state.t,request})
  save(id+'/trace.json',{id,frames,turns,outcome:state.status})
 }
 save(id+'/trace.json',{id,frames,turns,outcome:state.status,end:state.t})
 console.log('END',id,state.status,state.t)
 await page.evaluate(()=>Live.dispose())
}
const errors=[]
await Promise.all(Array.from({length:8},()=>laboratory(async page=>{
 while(jobs.length){
  const job=jobs.shift()
  try{await trial(page,job)}catch(e){errors.push(job.id);console.error(job.id,e.message.slice(0,340))}
 }
})))
if(errors.length)throw Error(errors.join())
