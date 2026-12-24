import {episode,oracle,labels} from './kernel'
import {kitchen,visualAgent} from './scene'
const $=id=>document.getElementById(id)
let e,s,agent,frame=0,playing=0
function pause(){cancelAnimationFrame(playing);playing=0;$('play').textContent='播放'}
function draw(){
 s.sync(e.sample(frame/4))
 for(const mode of ['full','limited'])$(mode).getContext('2d').drawImage(s.render(mode),0,0)
 $('time').max=e.clock()*4;$('time').value=frame
 $('clock').textContent=(frame/4).toFixed(2)+' / '+e.clock().toFixed(2)+' s'
 $('actions').replaceChildren()
 if($('mode').value==='manual'&&frame===e.clock()*4)for(const id of agent.actions()){
  const b=document.createElement('button');b.textContent=labels[id];b.dataset.action=id
  b.onclick=()=>{agent.execute(id);frame=e.clock()*4;draw()};$('actions').append(b)
 }
 $('state').textContent=frame===e.clock()*4?e.outcome():'回放'
}
function open(){
 $('reviewLink').hash='04-L'+$('level').value
 pause();s?.dispose();const l=+$('level').value,seed=+$('seed').value
 e=$('mode').value==='manual'?episode(l,seed):oracle(l,seed)
 s=kitchen(l);agent=visualAgent(e,s,'limited');frame=0
 $('goal').textContent=l===1?'把两锅分别送上保温盘，保证两份都在适熟区间。先取哪锅？':'先暂存一锅，再转移另一锅。两份离火后都在冷却，何时一起装盘？'
 $('rules').textContent=l===1?'取一锅需 2 秒，中途离火；保温盘保持离火时的熟度。两锅的目标范围均为 8.8–10.4。':'取一锅需 2 秒，中途离火后每秒冷却 0.4。两份一起装盘需 1 秒，完成时均须落在 7.6–8.2。'
 for(const [id,file] of [['movie','dual-view.mp4'],['plate','plate.png'],['cert','certificate.json'],['trace','trajectory.json']])$(id).href='evidence/04-L'+l+'/'+file
 draw()
}
for(let seed=0;seed<8;seed++)$('seed').add(new Option(seed,seed))
for(const id of ['level','mode','seed'])$(id).onchange=open
$('reset').onclick=open;$('time').oninput=()=>{pause();frame=+$('time').value;draw()}
$('play').onclick=()=>{
 if(playing){pause();return}if(frame>=e.clock()*4)frame=0
 const base=frame,start=performance.now()
 function loop(now){frame=Math.min(e.clock()*4,base+Math.max(0,Math.floor((now-start)/250)));draw()
  if(frame===e.clock()*4)pause();else playing=requestAnimationFrame(loop)}
 $('play').textContent='暂停';playing=requestAnimationFrame(loop)
}
open()
