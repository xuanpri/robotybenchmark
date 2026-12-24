export {openPolicy} from './policy'
import design from './design.json'
import {label} from './rules'
import {replay,session,oracle} from './runner'
import {device,studio,frame} from './scene'
const $=id=>document.getElementById(id),dev=device()
let rig,e,t=0,playing=false,last=0
const id=()=>$('level').value
function option(value,text){const o=document.createElement('option');o.value=value;o.textContent=text;return o}
for(const d of design)$('level').append(option(d['设计 ID'],d['设计 ID']+'　'+d['任务']))
for(let i=0;i<8;i++)$('seed').append(option(i,i))
function stop(){playing=false;$('play').textContent='播放'}
function draw(){
 const state=frame(e,t);rig.sync(state)
 for(const eye of ['full','limited'])$(eye).getContext('2d').drawImage(rig.render(eye),0,0)
 $('time').max=e.state().t;$('time').value=t;$('clock').textContent=t.toFixed(2)+' s'
 $('status').textContent=t===e.state().t?e.state().outcome:'回放'
 const command=e.history.find(r=>r.before.t<=t&&t<r.after.t)??e.history.at(-1)
 $('command').textContent=command?label(id(),command.a):''
 $('actions').replaceChildren()
 if($('mode').value==='manual'&&t===e.state().t)for(const a of e.actions()){
  const b=document.createElement('button');b.dataset.action=a;b.textContent=label(id(),a);b.onclick=()=>{stop();t=e.state().t;e.step(a);draw();play()};$('actions').append(b)
 }
}
function open(){
 $('reviewLink').hash=id()
 stop();rig?.dispose();rig=studio(id(),dev);const seed=+$('seed').value
 e=$('mode').value==='manual'?session(id(),seed):replay(id(),seed,oracle(id(),seed).plan)
 t=0;const d=design.find(d=>d['设计 ID']===id())
 $('goal').textContent=d['Agent 必须做的决定'];$('hint').textContent=d['遮挡前线索']+'。'+d['隐藏演化']+'。'
 for(const [a,file] of Object.entries({video:'dual-view.mp4',plate:'plate.jpg',cert:'certificate.json',traj:'trajectory.json'}))$(a).href='evidence/'+id()+'/'+file
 draw()
}
function play(){playing=true;last=performance.now();$('play').textContent='暂停';requestAnimationFrame(raf)}
$('inspect').onclick=()=>{const hit=e.history.find(r=>/^(act|pick|send|store)/.test(r.a));if(hit){stop();t=hit.before.t;draw();play()}}
function raf(now){if(!playing)return;if(now-last>=180){t=Math.min(e.state().t,t+.25);last=now;draw();if(t>=e.state().t)stop()}if(playing)requestAnimationFrame(raf)}
$('play').onclick=()=>{if(playing)return stop();if(!e.state().t)return;if(t===e.state().t)t=0;play()}
$('time').oninput=()=>{stop();t=+$('time').value;draw()}
for(const a of ['level','mode','seed'])$(a).onchange=open
$('reset').onclick=open
const notesKey='atlas-sets-v3-notes'
$('save').onclick=()=>{const text=$('note').value.trim();if(!text)return;const notes=JSON.parse(localStorage.getItem(notesKey)||'[]');notes.push({id:id(),seed:e.p.seed,t,text});localStorage.setItem(notesKey,JSON.stringify(notes));$('note').value='';$('saved').textContent='已保存 '+id()+' · '+t+' s'}
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([localStorage.getItem(notesKey)||'[]'],{type:'application/json'}));a.download='atlas-sets-v3-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),100)}
if(design.some(d=>d['设计 ID']===location.hash.slice(1)))$('level').value=location.hash.slice(1)
open()
// Researcher-only capture of the currently loaded, actually executed episode.
export function capture(){
 const c=document.createElement('canvas');c.width=1024;c.height=320;const ctx=c.getContext('2d'),frames=[]
 for(let tick=0;tick<=e.state().t*4;tick++){const f=frame(e,tick/4);rig.sync(f);ctx.drawImage(rig.render('full'),0,0);ctx.drawImage(rig.render('limited'),512,0);frames.push(c.toDataURL('image/jpeg',.92).split(',')[1])}
 draw();return {frames,trajectory:{seed:e.p.seed,id:id(),params:e.p,commands:e.history,sampleHz:4,outcome:e.state().outcome}}
}
