import {catalog,session,hz} from './playback'
const $=id=>document.getElementById(id),select=$('level'),timeline=$('time'),images=[$('full'),$('limited')],speed=$('speed')
for(const row of catalog)for(const level of [1,2])select.add(new Option(row.en+' · L'+level,row.id+'-'+level))
let measuredOnset=null,live,frame=0,playing=false,manual=false,present=false,last=0,acc=0,handle=0,drag=null
function halt(){playing=false;cancelAnimationFrame(handle);$('play').textContent='▶ Play'}
function copy(canvas,src){canvas.getContext('2d').drawImage(src,0,0)}
function paint(){
 const [a,b]=live.pair(frame)
 copy(images[0],present?live.s.render('presentation'):a);copy(images[1],b)
 timeline.max=live.end();timeline.value=frame
 const t=frame/hz,p=live.phases(),row=catalog.find(r=>r.id===live.e.id)
 const dir='embodied-v2/evidence/'+live.e.id+'-'+live.e.level+'/'
 $('video').href=dir+'dual-view.mp4';$('trajectory').href=dir+'trajectory.json';$('certificate').href=dir+'certification.json'
 $('task').textContent=row.zh+' · L'+live.e.level
 $('goal').textContent=row.mechanism+'　/　'+(live.e.level===1?row.l1:row.l2)
 $('clock').textContent=(t*live.e.seconds).toFixed(2)+' s / '+(live.e.clock()*live.e.seconds).toFixed(2)+' s'
 const entries=[['Initial observation',0],['Dynamics observation',.5],['Transition',p.transition],['Occlusion onset',measuredOnset],['Hidden evolution',measuredOnset==null?null:Math.min(p.commit??live.e.clock(),measuredOnset+.25)],['Decision',p.decision],['Commit / execute',p.commit],['Terminal',p.terminal]]
 $('markers').replaceChildren(...entries.filter(x=>x[1]!=null&&x[1]<=live.e.clock()).map(([label,n])=>{const b=document.createElement('button');b.textContent=label+' · '+(n*live.e.seconds).toFixed(2)+'s';b.onclick=()=>seek(n*hz);return b}))
 $('state').textContent=t===p.terminal?live.e.outcome():live.e.sample(t).action??'Initial observation'
 $('actions').replaceChildren()
 if(manual&&frame===live.end())for(const id of live.agent.actions()){const b=document.createElement('button');b.textContent=live.label(id);b.onclick=()=>{const old=live.end();live.agent.execute(id);
   // Researcher-only optical check over the just-committed manual path.
   for(let i=old;i<=live.end();i++){const snap=live.e.sample(i/hz);if(snap.action?.startsWith('execute'))break
    live.s.sync(snap);if(live.s.evidence('limited')===0)measuredOnset??=i/hz;else measuredOnset=null}
   frame=old;paint();play()};$('actions').append(b)}
 $('leftlabel').textContent=present?'PRESENTATION · DRAG TO ORBIT':'FULL OBSERVATION'
 $('presentation').setAttribute('aria-pressed',String(present));$('mode').value=manual?'manual':'oracle'
}
function seek(n){halt();frame=Math.min(live.end(),Math.max(0,Math.round(n)));paint()}
function play(){if(playing){halt();return}if(frame>=live.end()){if(manual)return;frame=0}playing=true;last=performance.now();acc=0;$('play').textContent='Ⅱ Pause'
 function loop(now){if(!playing)return;acc+=(now-last)*Number(speed.value)*hz/(1000*live.e.seconds);last=now
  if(acc>=1){const count=Math.floor(acc);acc-=count;frame=Math.min(live.end(),frame+count);paint()}
  if(frame>=live.end())halt();else handle=requestAnimationFrame(loop)
 }handle=requestAnimationFrame(loop)
}
function open(){halt();live?.s.dispose();const [id,l]=select.value.split('-');live=session(id,Number(l),0,512,320,manual);present=false;measuredOnset=manual?null:window.levelOnsets[select.value]??null;frame=0;paint()}
select.onchange=()=>{location.hash=select.value;open()};$('mode').onchange=()=>{manual=$('mode').value==='manual';open()};$('play').onclick=play
$('restart').onclick=open;$('prev').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1);timeline.oninput=()=>seek(+timeline.value)
$('presentation').onclick=()=>{present=!present;paint()};$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('viewer').requestFullscreen()
images[0].onpointerdown=ev=>{if(present){drag=[ev.clientX,ev.clientY];images[0].setPointerCapture(ev.pointerId)}}
images[0].onpointerup=()=>drag=null;images[0].onpointermove=ev=>{if(drag){live.s.orbit((drag[0]-ev.clientX)*.01,(ev.clientY-drag[1])*.01,0);drag=[ev.clientX,ev.clientY];paint()}}
images[0].onwheel=ev=>{if(present){ev.preventDefault();live.s.orbit(0,0,ev.deltaY*.012);paint()}}
if([...select.options].some(o=>o.value===location.hash.slice(1)))select.value=location.hash.slice(1)
open()
