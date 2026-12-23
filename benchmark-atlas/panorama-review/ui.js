import {rule,readout} from './rules'
import previousReview from './review-8da08015c3ad.json'
import {targetNames} from './targets'
import {belowFloor,visibleCounts} from './visibility'
import {catalog,openLevel,hz} from './scene'
const el=id=>document.getElementById(id)
const select=el('level'),slider=el('slider'),note=el('note')
const edition=window.reviewEdition,store='atlas-panorama-comments-'+edition
let notes=[],persist=true
try{notes=JSON.parse(localStorage.getItem(store)||'[]')}catch{persist=false}
let live,key,frame=0,animation=0,anchor=null
function halt(){cancelAnimationFrame(animation);animation=0;el('play').textContent='播放'}
function entries(){
 el('list').replaceChildren()
 for(const row of notes.filter(n=>n.level===key)){
  const li=document.createElement('li'),jump=document.createElement('button')
  jump.textContent=row.seconds.toFixed(2)+' s';jump.onclick=()=>seek(row.frame)
  li.append(jump,document.createTextNode('　'+row.kind+' · '+row.comment));el('list').append(li)
 }
}
function paint(){
 const [a,b]=live.pair(frame)
 el('full').getContext('2d').drawImage(a,0,0);el('limited').getContext('2d').drawImage(b,0,0)
 slider.value=frame;el('clock').textContent=(frame/hz).toFixed(2)+' / '+(live.end()/hz).toFixed(2)+' s'
 const diagnostic=readout(live.e,frame/hz)
 el('readout').textContent=diagnostic?'研究者读数　'+diagnostic:''
 const row=window.visibility[key].rows[frame]
 el('metrics').textContent='目标可见像素　'+targetNames(live.e.id,live.e.level).map((name,i)=>name+' '+row.targets[i]).join('　/　')+'　·　合计 '+row.total+(row.smoke?.includes(0)?'　·　无烟出口标志 '+row.exitPixels.filter(n=>n!==null).join(' / ')+' px':'')
}
function seek(i){halt();frame=Math.max(0,Math.min(live.end(),i));paint()}
function open(){
 halt();live?.s.dispose();key=select.value
 const [id,l]=key.split('-'),level=Number(l),task=catalog.find(t=>t.id===id)
 live=openLevel(id,level);frame=0;slider.max=live.end()
 el('title').textContent=task.zh+' · L'+level
 el('optics').textContent=({conveyor:'Full 从打开检查顶盖的输送机上方观察；Limited 保留完整罩壳。',ball:'Full 从打开检查顶盖的碰撞轨道上方观察；Limited 保留完整罩壳。'})[id]||''
 el('goal').textContent=task.mechanism+'　/　'+(level===1?task.l1:task.l2)
 if(id==='conveyor'&&level===2)el('goal').textContent='在共用进料带上跟踪两件包裹，选分流支线并掌握拨杆时机。'
 el('rule').textContent=rule(id,level)
 const prior=el('prior');prior.replaceChildren()
 for(const n of previousReview.annotations.filter(n=>n.level===key)){
  const b=document.createElement('button');b.textContent=n.seconds+'s · '+n.comment;b.onclick=()=>seek(n.frame);prior.append(b)
 }
 const markers=el('marks'),p=live.phases();markers.replaceChildren()
 for(const [label,t] of [['初始',0],['观察',1],['转身后',p.hidden],['选路',p.decision],['提交',p.commit],['终局',p.terminal]]){
  const button=document.createElement('button');button.textContent=label+' '+t+'s';button.onclick=()=>seek(t*hz);markers.append(button)
 }
 const rows=window.visibility[key].rows
 const minimum=row=>Math.min(...visibleCounts(row))
 const worst=rows.reduce((a,b)=>minimum(b)<minimum(a)?b:a)
 const weakest=document.createElement('button');weakest.textContent='最小目标面积 '+worst.t+'s';weakest.onclick=()=>seek(worst.t*hz);markers.append(weakest)
 const bad=rows.find(belowFloor)
 if(bad){const button=document.createElement('button');button.textContent='定位低可见帧 '+bad.t+'s';button.onclick=()=>seek(bad.t*hz);markers.append(button)}
 paint();entries();location.hash=key
}
for(const task of catalog)for(const l of [1,2])select.add(new Option(task.en+' · L'+l,task.id+'-'+l))
const [initialKey,initialTime]=location.hash.slice(1).split('@')
if([...select.options].some(x=>x.value===initialKey))select.value=initialKey
select.onchange=()=>{if(note.value.trim()&&!confirm('切换关卡会丢弃尚未保存的批注，继续吗？')){select.value=key;return}note.value='';anchor=null;open()}
el('play').onclick=()=>{
 if(animation){halt();return}if(frame===live.end())frame=0
 const start=performance.now(),first=frame;el('play').textContent='暂停'
 function run(now){const target=Math.min(live.end(),first+Math.floor((now-start)*hz/1000))
  if(frame!==target){frame=target;paint()}if(frame===live.end())halt();else animation=requestAnimationFrame(run)}
 animation=requestAnimationFrame(run)
}
slider.oninput=()=>seek(Number(slider.value));el('prev').onclick=()=>seek(frame-1);el('next').onclick=()=>seek(frame+1)
note.onfocus=halt
note.oninput=()=>{
 if(!note.value.trim())anchor=null
 else if(anchor===null)anchor=frame
 el('status').textContent=anchor===null?'':'批注位置：'+key+' · '+(anchor/hz).toFixed(2)+' s'
}
el('save').onclick=()=>{
 const comment=note.value.trim();if(!comment){note.focus();return}
 const marked=anchor??frame
 notes.push({level:key,seed:0,frame:marked,seconds:marked/hz,kind:el('kind').value,comment})
 try{localStorage.setItem(store,JSON.stringify(notes))}catch{persist=false}
 note.value='';anchor=null;entries();el('status').textContent=persist?'已保存到当前浏览器。':'浏览器存储不可用，请在离开前导出。'
}
el('export').onclick=async()=>{
 const blob=new Blob([JSON.stringify({edition,annotations:notes},null,2)],{type:'application/json'})
 const name='panorama-review-'+edition+'-notes.json'
 if(window.showSaveFilePicker){
  try{
   const file=await window.showSaveFilePicker({suggestedName:name,types:[{description:'审阅批注',accept:{'application/json':['.json']}}]})
   const stream=await file.createWritable();await stream.write(blob);await stream.close()
   el('status').textContent='批注已导出到所选文件。';return
  }catch(error){if(error.name==='AbortError')return}
 }
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
open()
if(initialKey===key&&initialTime&&Number.isFinite(Number(initialTime)))seek(Math.round(Number(initialTime)*hz))
