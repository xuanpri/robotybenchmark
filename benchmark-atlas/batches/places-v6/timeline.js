import reviewStages from './stages.json'
import design from '../sets-v3/design.json'
import {frame,studio,device,revised} from './scene'
import {replay,session,oracle} from './runner'
import {label} from '../sets-v4/rules'
import {episode,oracle as cook,labels} from '../sets-v4/kitchen-kernel'
import {kitchen} from '../04-stall/scene'
import {openLevel,catalog} from '../../panorama-review/scene'

const $=id=>document.getElementById(id)
const refs=catalog.filter(row=>['oven','dock','conveyor','green'].includes(row.id))
const names=new Map([['04','双锅同步出餐'],...design.map(row=>[row['设计 ID'].split('-')[0],row['任务']])])
for(const [key,name] of names)$('task').add(new Option(key+' · '+name,key))
for(const row of refs)$('task').add(new Option('首批参照 · '+row.zh,row.id))
for(let seed=0;seed<8;seed++)$('seed').add(new Option(seed,seed))
const storage='atlas-sets-v4-timeline-notes-1'
let notes={},persistent=true,legacy=[]
try{
 notes=JSON.parse(localStorage.getItem(storage)||'{}')
 legacy=Object.values(JSON.parse(localStorage.getItem('atlas-sets-v3-review-notes-1')||'{}'))
}catch{persistent=false}
let live,renderer,tick=0,handle=0,context
function button(text,click){const b=document.createElement('button');b.textContent=text;b.onclick=click;return b}
function openRun(task,level,seed,manual){
 const id=task+'-L'+level
 const ref=refs.find(row=>row.id===task)
 if(ref){
  const run=openLevel(task,level)
  return {goal:ref['l'+level],end:()=>run.end()/4,draw:n=>run.pair(n).forEach((src,i)=>copy(i?'limited':'full',src)),
   records:()=>run.e.segments,caption:a=>a,actions:()=>[],dispose:()=>run.s.dispose(),outcome:run.e.outcome}
 }
 if(task==='04'){
  const e=manual?episode(level,seed):cook(level,seed),rig=kitchen(level)
  return {goal:level===1?'按适熟顺序取锅并送上保温盘。':'安排两锅离火和转运的顺序，考虑冷却，在合适时刻同时装盘。',
   end:e.clock,records:()=>e.records.map(r=>({...r,action:r.id})),caption:a=>labels[a],actions:e.legal,step:e.step,outcome:e.outcome,
   draw:n=>{rig.sync(e.sample(n/4));for(const eye of ['full','limited'])copy(eye,rig.render(eye))},dispose:()=>rig.dispose()}
 }
 const e=manual?session(id,seed):replay(id,seed,oracle(id,seed).plan)
 renderer??=device()
 const rig=studio(id,renderer)
 return {goal:design.find(r=>r['设计 ID']===id)['Agent 必须做的决定'],end:()=>e.state().t,
  records:()=>e.history.map(r=>({action:r.a,start:r.before.t,end:r.after.t})),caption:a=>task==='46'&&a==='walk'?'移至备片槽':label(id,a),actions:()=>e.actions(),step:a=>e.step(a),outcome:()=>e.state().outcome,
  draw:n=>{rig.sync(frame(e,n/4));for(const eye of ['full','limited'])copy(eye,rig.render(eye))},dispose:()=>rig.dispose()}
}
function copy(eye,src){$(eye).getContext('2d').drawImage(src,0,0)}
function pause(){cancelAnimationFrame(handle);handle=0;$('play').textContent='播放'}
function seek(n){pause();tick=Math.min(live.end()*4,Math.max(0,n));paint()}
function play(){
 if(handle){pause();return}
 if(!live.end())return
 if(tick===live.end()*4)seek(0)
 const start=performance.now(),base=tick,speed=+$('speed').value
 function loop(now){
  const n=Math.min(live.end()*4,base+Math.floor(Math.max(0,now-start)*speed/250))
  if(n!==tick){tick=n;paint()}
  if(tick===live.end()*4)pause();else handle=requestAnimationFrame(loop)
 }
 $('play').textContent='暂停';handle=requestAnimationFrame(loop)
}
function current(){
 const commands=context.mode==='manual'?live.records().map(r=>r.action):[]
 return {...context,commands,tick,seconds:tick/4,eye:$('eye').value}
}
const noteKey=r=>JSON.stringify([...(['04-stall','places-v5','places-v6'].includes(r.version)?[r.version]:[]),r.id,r.seed,r.mode,r.commands,r.tick,r.eye])
function annotations(){
 const r=current()
 $('note').value=notes[noteKey(r)]?.text||''
 $('anchor').textContent=r.id+' · '+r.seconds.toFixed(2)+' s'
 $('saved').textContent=(persistent?'已保存 ':'本页暂存，请导出 ')+Object.keys(notes).length+' 条时间线批注'
 $('entries').replaceChildren(...Object.values(notes).filter(n=>n.version===r.version&&n.id===r.id&&n.mode===r.mode&&n.seed===r.seed&&JSON.stringify(n.commands)===JSON.stringify(r.commands)).map(n=>button(n.seconds+' s · '+n.eye,()=>{$('eye').value=n.eye;seek(n.tick)})))
}
function paint(){
 live.draw(tick)
 $('time').max=live.end()*4;$('time').value=tick
 $('clock').textContent=(tick/4).toFixed(2)+' / '+live.end().toFixed(2)+' s'+(tick===live.end()*4?' · '+live.outcome():'')
 for(const b of $('markers').children)b.setAttribute('aria-current',String(+b.dataset.start<=tick/4&&tick/4<+b.dataset.end))
 $('actions').replaceChildren()
 if(context.mode==='manual'&&tick===live.end()*4)for(const a of live.actions())$('actions').append(button(live.caption(a),()=>{pause();live.step(a);markers();paint();play()}))
 annotations()
}
function markers(){
 const buttons=live.records().map(r=>{const b=button(r.start+' s · '+live.caption(r.action),()=>seek(r.start*4));b.dataset.start=r.start;b.dataset.end=r.end;return b})
 $('markers').replaceChildren(...buttons,button(live.end()+' s · 轨迹末帧',()=>seek(live.end()*4)))
}
function open(){
 pause();live?.dispose()
 const task=$('task').value,level=$('level').value,id=task+'-'+level,ref=refs.find(r=>r.id===task)
 $('seed').disabled=$('mode').disabled=!!ref
 if(ref){$('seed').value='0';$('mode').value='oracle'}
 context={id,level,seed:+$('seed').value,mode:$('mode').value,version:ref?'panorama-review':task==='04'?'04-stall':revised(id)?'places-v6':'places-v5'}
 live=openRun(task,+level.slice(1),context.seed,context.mode==='manual')
 $('title').textContent=id+' · '+(ref?'首批参照 · '+ref.zh:names.get(task))
 const stages = context.seed === 0 && context.mode === 'oracle' ? reviewStages[id] : null
 $('evidence').replaceChildren(...Object.entries(stages || {}).map(([name,frame]) => button(name+' · '+frame/4+' s', () => seek(frame))))
 $('goal').textContent=live.goal;tick=0;markers();paint()
}
$('note').onfocus=pause
$('note').oninput=()=>{
 const r=current(),key=noteKey(r),text=$('note').value
 if(text.trim())notes[key]={...r,text};else delete notes[key]
 try{localStorage.setItem(storage,JSON.stringify(notes));persistent=true}catch{persistent=false}
 annotations()
}
$('export').onclick=()=>{
 const a=document.createElement('a'),payload={schema:'atlas-timeline-review/v1',annotations:Object.values(notes),legacyImageAnnotations:legacy}
 a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download='atlas-places-timeline-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
for(const id of ['task','level','seed','mode'])$(id).onchange=open
$('reset').onclick=open;$('prev').onclick=()=>seek(tick-1);$('next').onclick=()=>seek(tick+1)
$('speed').onchange=()=>{if(handle){pause();play()}}
$('eye').onchange=()=>{pause();annotations()}
$('play').onclick=play;$('time').oninput=()=>seek(+$('time').value)
const [initial,grade]=location.hash.slice(1).split('-')
$('task').value=Array.from($('task').options).some(o=>o.value===initial)?initial:'12'
$('level').value=grade==='L2'?'L2':'L1'
open()
