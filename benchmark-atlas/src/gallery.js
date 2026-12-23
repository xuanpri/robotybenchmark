import {catalog,world,open,plan} from './tasks'
import {studio} from './studio'
import {gpu} from './gate-camera'
import {legacyController} from './legacy'
const $=s=>document.querySelector(s),data=window.release
const legacyNames={gate:['时序闸门','Temporal Gate','液压闸门周期'],patrol:['巡逻气闸','Discrete Patrol','端点停顿与折返']}
const labels={VISUAL_VALIDATED:'视觉已验证',HEADLESS_VALIDATED:'无渲染验证通过',INTERACTIVE:'可交互'}
const release=data.rows.map(row=>({...row,...catalog.find(r=>r.id===row.id)})).sort((a,b)=>a.level-b.level||a.number-b.number)
for(const [id,[zh,en,mechanism]] of Object.entries(legacyNames)){
 release.push({id,legacy:true,zh,en,mechanism,status:data.legacy[id].galleryStatus,seed:0,level:0,oracleOutcome:data.legacy[id].members[0].oracle,number:id==='gate'?11:12})
}
const root='evidence/levels/'
function dir(row){return root+row.id+'-'+row.level+'/'}
const imgSrc=r=>r.legacy?'evidence/calibration/'+r.id+'-cover.png':dir(r)+'cover.png'
function cards(){
 const text=$('#search').value.toLowerCase(),filter=$('#levels').value
 const matched=release.filter(r=>(r.zh+r.en+r.mechanism).toLowerCase().includes(text)&&(filter==='all'||String(r.level)===filter))
 $('#cards').replaceChildren(...matched.map(r=>{
 const b=document.createElement('button');b.className='card';b.type='button'
 b.innerHTML='<img loading="lazy" src="'+imgSrc(r)+'" alt="'+r.zh+' 三维场景"><div class="cardmeta"><span>'+String(r.number).padStart(2,'0')+' · '+r.en+'</span><span>'+ (r.legacy?'LEGACY':('L'+r.level))+'</span></div><h2>'+r.zh+'</h2><p>'+r.mechanism+'</p><footer><span>'+labels[r.status]+'</span><span>'+ (r.oracleOutcome==='success'?'Oracle ✓':'Oracle 待验证') +'　↗</span></footer>'
 b.onclick=()=>show(r);return b
 }))
 $('#count').textContent=matched.length+' 个关卡'
}
$('#search').oninput=cards;$('#levels').onchange=cards
const dialog=$('#player'),canvas=$('#screen'),ctx=canvas.getContext('2d')
let active,engine,frames=[],index=0,timer,op,followingOracle=false
function stop(){clearInterval(timer);timer=null}
function frameInfo(){return frames[index]}
function paint(){
 if(!engine)return
 const snap=frameInfo(),mode=$('#camera').value,dual=mode==='dual',modes=dual?['full','limited']:[mode]
 const width=active.legacy?960:512,height=active.legacy?540:320
 canvas.width=dual?width*2:width;canvas.height=height
 for(const [j,m] of modes.entries()){engine.draw(snap,m);ctx.drawImage(engine.renderer.domElement,j*width,0,width,height)}
 $('#caption').textContent=dual?'Full　 /　 Limited':{full:'Full · 全视角',limited:'Limited · 受限视角',debug:'Debug · 评审机位'}[mode]
 const live=index===frames.length-1,running=snap.outcome==='running',cut=engine.config.cutoff
 $('#clock').textContent='T '+snap.tick+' / '+engine.config.deadline+'　·　'+({success:'成功',timeout:'超时',collision:'操作失败',vision:'被发现',swap:'路径冲突',committed:'执行中'}[snap.outcome]??(snap.tick<cut?'观察阶段':'决策阶段'))
 $('#timeline').max=String(frames.length-1);$('#timeline').value=String(index)
 $('#wait').disabled=!live||!running
 for(const btn of $('#choices').children)btn.disabled=!live||!running||snap.tick<cut
}
function reset(){
 stop();followingOracle=false;if(engine)engine.dispose()
 const seed=Number($('#seed').value),r=active.legacy?gpu(960,540):gpu(512,320)
 if(active.legacy){
   const legacy=legacyController(data.legacy[active.id],seed,r)
   engine={...legacy,renderer:r};op=[legacy.oracle,0]
 }else{
   const w=world(active.id,active.level,seed),ep=open(w),set=studio(active.id,active.level,r,w);let choice=null
   const snapshot=()=>{const {tick,outcome}=ep.agent.observe();return {tick,outcome,choice}}
   op=plan(w)[0];engine={config:w.config,renderer:r,snapshot,
    step(commit,k){if(commit)choice={start:ep.agent.observe().tick,branch:k,duration:w.config.span[k]}
      ep.agent.execute({id:commit?'act'+k:'wait'});return snapshot()},
    draw(s,m){set.draw(w.sample(s.tick),s.tick,m,w.config.cutoff,s.choice)},dispose:set.dispose}
 }
 frames=[engine.snapshot()];index=0
 $('#choices').replaceChildren(...engine.config.actions.map((name,k)=>{const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>{stop();followingOracle=false;advance(true,k)};return btn}))
 const status=active.legacy?active.status:active.visualMembers.includes(seed)?'VISUAL_VALIDATED':active.headlessMembers.includes(seed)?'HEADLESS_VALIDATED':'INTERACTIVE'
 $('#status').textContent=labels[status]+'　·　'+active.mechanism+'　·　当前成员 '+seed
 $('#oracle').disabled=!op;paint()
}
function advance(go=false,k=0){
 if(index<frames.length-1){index++;paint();return}
 if(frameInfo().outcome!=='running'){stop();return}
 const before=frameInfo(),next=engine.step(go,k)
 if(go&&!active.legacy)for(let t=before.tick+1;t<next.tick;t++){
   frames.push({...next,tick:t,outcome:'committed'})
 }
 frames.push(next);index=frames.length-1;paint()
 if(next.outcome!=='running')stop()
}
function playback(restartOracle=false){
 stop()
 if(restartOracle){reset();followingOracle=true}
 timer=setInterval(()=>{
  const go=followingOracle&&op&&frameInfo().tick===op[0]
  advance(Boolean(go),go?op[1]:0)
 },320)
}
function show(row){
 active=row;$('#name').textContent=row.zh;$('#english').textContent=row.en+'  /  '+(row.legacy?'Legacy':'L'+row.level)
 $('#description').textContent=row.legacy?(row.id==='gate'?'观察升降周期，在遮挡后选择出发时刻。':'离开观察窗后，预测巡逻机器人的位置并穿过气闸。'):row.level===1?row.l1:row.l2
 $('#status').textContent=labels[row.status]+'　·　'+row.mechanism
 $('#seed').replaceChildren(...Array.from({length:row.legacy?2:8},(_,i)=>new Option(String(i),String(i))))
 $('#seed').value=String(row.seed);$('#camera').value='dual'
 $('#artifacts').innerHTML=row.legacy?'<a href="evidence/calibration/dev.json">开发集认证</a> · <a href="evidence/calibration/frozen.json">冻结集认证</a>':
 '<a href="'+dir(row)+'validation.json">配置与验证</a> · <a href="'+dir(row)+'visual.json">视觉证据</a> · <a href="'+dir(row)+'oracle.webm">双视角录像</a> · <a href="'+dir(row)+'figure.png">论文图版</a>'
 if(!dialog.open)dialog.showModal();reset()
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{stop();engine?.dispose();engine=null}
$('#wait').onclick=()=>{stop();followingOracle=false;advance()};$('#reset').onclick=reset;$('#seed').onchange=reset;$('#camera').onchange=paint
$('#play').onclick=()=>playback(false);$('#pause').onclick=stop;$('#oracle').onclick=()=>playback(true)
$('#timeline').oninput=()=>{stop();index=Number($('#timeline').value);paint()}
cards()
