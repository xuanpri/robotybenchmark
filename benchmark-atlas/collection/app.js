import items from './inventory.json'
import oldStages from '../batches/places-v6/stages.json'
import additions from '../batches/completion/published.json'
import {openRun as newRun} from '../batches/completion/scene'
import reviewedStages from '../style-review/stages.json'
import {decorate,enabled,galleryView} from '../style-review/range'
import logicStages from '../style-review/logic/stages.json'
import {legacyCaption} from '../style-review/logic/captions'
const stages={...oldStages,...additions,...reviewedStages,...logicStages}
import {episode,oracle as originalOracle} from '../embodied-v2/episode'
import {views} from '../panorama-review/scene'
import {sensors} from '../panorama-review/sensors'
import {kitchen} from '../batches/04-stall/scene'
import {episode as cook,oracle as cookOracle,labels} from '../batches/sets-v4/kitchen-kernel'
import {studio} from '../style-review/warehouse'
import {device,frame} from '../batches/places-v6/scene'
import {replay,session,oracle} from '../batches/places-v6/runner'
import {label} from '../batches/sets-v4/rules'
const $=id=>document.getElementById(id)
let item,run,renderer,tick=0,timer=0
const captions=a=>item.id.startsWith('46-')&&a==='walk'?'移至备片槽':label(item.id,a)
function load(it,seed,manual){
 if(additions[it.id]){renderer??=device();return newRun(it.id,seed,manual,renderer)}
 const level=Number(it.id.at(-1))
 if(it.legacy){
  const e=episode(it.legacy,level,seed)
  if(!manual&&!originalOracle(e))throw Error('该开发世界的 Oracle 未成功')
  const [eye,at,fov]=galleryView(it.id,views[it.legacy]),s=sensors(e,512,320,{eye,at,fov},enabled(it.id)?p=>decorate(p,it.id):null)
  return {end:e.clock,commands:()=>e.segments,actions:e.legal,step:e.step,outcome:e.outcome,caption:a=>legacyCaption(it.legacy,a),draw:t=>s.pair(e.sample(t)),dispose:s.dispose}
 }
 if(it.id.startsWith('04-')){
  const e=manual?cook(level,seed):cookOracle(level,seed),s=kitchen(level)
  return {end:e.clock,commands:()=>e.records.map(r=>({...r,action:r.id})),actions:e.legal,step:e.step,outcome:e.outcome,caption:a=>labels[a],draw:t=>{s.sync(e.sample(t));return drawEyes(s)},dispose:s.dispose}
 }
 const e=manual?session(it.id,seed):replay(it.id,seed,oracle(it.id,seed).plan)
 renderer??=device()
 const s=studio(it.id,renderer)
 return {end:()=>e.state().t,commands:()=>e.history.map(r=>({action:r.a,start:r.before.t})),actions:()=>e.actions(),step:a=>e.step(a),outcome:()=>e.state().outcome,caption:captions,draw:t=>{s.sync(frame(e,t));return drawEyes(s)},dispose:s.dispose}
}
function copy(id,image){$(id).getContext('2d').drawImage(image,0,0)}
function drawEyes(s){for(const eye of ['full','limited'])copy(eye,s.render(eye))}
function button(name,fn){const el=document.createElement('button');el.textContent=name;el.onclick=fn;return el}
function stop(){clearInterval(timer);timer=0;$('play').textContent='播放'}
function paint(){
 const pair=run.draw(tick/4);if(pair)pair.forEach((im,i)=>copy(i?'limited':'full',im))
 $('time').max=run.end()*4;$('time').value=tick
 $('clock').textContent=(tick/4).toFixed(2)+' / '+run.end().toFixed(2)+' s'+(tick===run.end()*4?' · '+run.outcome():'')
 $('actions').replaceChildren()
 if($('mode').value==='manual'&&tick===run.end()*4)for(const a of run.actions())$('actions').append(button(run.caption(a),()=>{stop();run.step(a);markers();paint();play()}))
 window.dispatchEvent(new Event('atlas-frame'))
}
function seek(n){stop();tick=Math.min(run.end()*4,Math.max(0,n));paint()}
function play(){if(timer){stop();return}if(!run.end())return;if(tick===run.end()*4)tick=0
 $('play').textContent='暂停';timer=setInterval(()=>{tick++;paint();if(tick>=run.end()*4)stop()},250/+$('speed').value)}
function markers(){
 const controls=run.commands().map(r=>button(r.start+' s · '+run.caption(r.action),()=>seek(4*r.start)))
 if($('seed').value==='0'&&$('mode').value==='oracle')for(const [name,n] of Object.entries(stages[item.id]||{}))controls.push(button(name,()=>seek(n)))
 $('marks').replaceChildren(...controls)
}
function open(){stop();run?.dispose();run=null
 const id=location.hash.slice(1);item=items.find(i=>i.id===id)
 $('shelf').hidden=!!item;$('detail').hidden=!item;if(!item)return
 $('title').textContent=item.id+' · '+item.name;$('goal').textContent=item.goal
 run=load(item,+$('seed').value,$('mode').value==='manual');markers();seek(0)
}
for(let i=0;i<8;i++)$('seed').add(new Option(i,i))
const initialSeed=new URLSearchParams(location.search).get('seed')
if(/^[0-7]$/.test(initialSeed))$('seed').value=initialSeed
$('seed').onchange=$('mode').onchange=$('reset').onclick=open
$('play').onclick=play;$('prev').onclick=()=>seek(tick-1);$('next').onclick=()=>seek(tick+1)
$('time').oninput=()=>seek(+$('time').value);$('speed').onchange=()=>{if(timer){stop();play()}}
function filter(){
 const q=$('search').value.trim().toLowerCase();let count=0
 for(const a of document.querySelectorAll('.card')){const match=(!q||(a.hash+a.textContent).toLowerCase().includes(q))&&(!$('theme').value||a.dataset.theme===$('theme').value)&&(!$('grade').value||a.dataset.grade===$('grade').value);a.hidden=!match;if(match)count++}
 $('count').textContent=count+' 关'
}
$('search').oninput=$('grade').onchange=$('theme').onchange=filter
window.addEventListener('hashchange',()=>{$('mode').value='oracle';$('seed').value=0;open();scrollTo(0,0)})
export function anchor(){return item&&run?{id:item.id,seed:+$('seed').value,mode:$('mode').value,tick,seconds:tick/4,commands:$('mode').value==='manual'?run.commands().map(r=>r.action):[]}:null}
export {stop,seek}
filter();open()
