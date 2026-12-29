<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>36-L2　客厅清洁机避让</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#163d3d;background:#f6f4ed;font:15px/1.65 system-ui,sans-serif;font-variant-numeric:tabular-nums}header{background:#153e3d;color:#fff9e8}main,header>div{max-width:1520px;margin:auto;padding:20px 3.5%}h1,h2,p{margin:4px 0}h1{font-size:26px}h2{font-size:20px}small{letter-spacing:.14em;color:#f3cf94}a{color:#196462;text-underline-offset:4px}header a{color:#fcdda6}nav,.row,.choice{display:flex;align-items:center;flex-wrap:wrap;gap:10px}nav{justify-content:space-between}label{display:grid;gap:4px;color:#476261;font-size:13px}button,select{border:1px solid #c2d2cd;padding:8px 12px;border-radius:7px;background:white;color:#143d3b;font:inherit;font-size:14px;cursor:pointer}button:hover,.on{background:#185856;color:white}button:disabled{opacity:.4;cursor:default}section{background:white;border-radius:12px;margin:14px 0;padding:16px;box-shadow:0 2px 5px #193c3410}.views{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}figure{margin:0;min-width:0}canvas{width:100%;display:block;border-radius:9px;background:#dce4da;cursor:zoom-in}canvas:fullscreen{object-fit:contain}figcaption{display:flex;justify-content:space-between;margin:4px 0;font-weight:600}output{font-size:21px;color:#a75124;font-weight:600}input{flex:1;min-width:140px;accent-color:#187572}#timeline{padding:13px 0 2px}.good{color:#076754}.bad{color:#a03a14}.notes{width:100%;border:1px solid #cbdbd5;border-radius:8px;min-height:70px;padding:10px;font:inherit}#points button{padding:4px 9px}#windows{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin:10px 0;align-items:center;text-align:center;min-width:570px}#windows button{padding:4px 0;border:0}.free{background:#ccede0;color:#155d50}.busy{background:#f5e7dc;color:#844327}#windows .picked{outline:2px solid #154645}#summary{margin-top:10px}.muted{color:#5c7170;font-size:14px}details{margin-top:12px}summary{cursor:pointer}@media(max-width:820px){.views{grid-template-columns:1fr}main{padding:10px}section{padding:10px}}
</style>
<header><div><nav><small>OUT-OF-VIEW　 /　 36-L2　 /　 CLEANING ROBOTS</small><div><a href="review.html">实验分析与排名</a>　<a href="predictions.csv">逐题数据</a>　<a href="protocol.md">实验方案</a></div></nav><h1>客厅推车避让 · 视觉推演版</h1>观察横向清扫路线，选择左侧 I 或右侧 II 通道，找出最早可安全推行的 4 秒。</div></header>
<main><div class="choice">
<label>清洁机数量<select id="n"><option value="3">N3 · 三台</option><option value="2">N2 · 两台</option></select></label>
<label>速度分布<select id="d"><option value="1">D1 · 随机速度</option><option value="0">D0 · 固定速度</option></select></label>
<label>运动规则<select id="p"><option value="0">P0 · 边界折返</option><option value="1" selected>P1 · 2 秒额外反向</option></select></label>
<label>上下文<select id="h"><option value="0">H0 · 无历史</option><option value="1">H1 · 历史无答案</option><option value="2">H2 · 历史有答案</option></select></label>
<label>轮次与序列<select id="q"></select></label><label>回放方案<select id="mode"><option value="oracle">最早安全方案</option><option value="full">Full 预测</option><option id="opt" value="limited">Limited 预测</option><option value="manual">手动试走</option></select></label>
</div>
<div class="views"><figure><figcaption>FULL · 全景<span id="fscore"></span></figcaption><canvas width="832" height="520" id="f"></canvas></figure><figure><figcaption>LIMITED · 第一人称<span id="lscore"></span></figcaption><canvas width="832" height="520" id="l"></canvas></figure></div>
<div class="row" id="timeline"><button id="play" class="on">播放</button><button id="back">− 0.25</button><input type="range" min="0" max="19" step=".01" id="time" value="3"><button id="next">+ 0.25</button><output id="clock"></output><strong id="phase"></strong></div>
<div id="points" class="row"></div>
<section><nav><h2 id="scheme"></h2><a id="record">查看实际 API 输入和预测 ↗</a></nav>
<p id="summary"></p><p class="muted">只有 0、1、2、3、5 秒的图片进入 API。第 5 秒选路，横移耗时 2 秒。清洁机圆心须始终在所选通道的安全带外。回放在首次违反净空规则时暂停，这不一定代表车体已接触。</p>
<div style="overflow:auto"><div id="windows"></div></div><p class="muted">点选格子手动试走。数字为出发秒数，深色描边为当前方案。双击画面可放大。键盘空格播放，左右键逐步查看。</p></section>
<section><nav><h2>逐帧批注</h2><button id="save">保存当前帧</button><button id="export">导出 JSON</button></nav><textarea class="notes" id="note" placeholder="记录画面、动线或判定问题"></textarea><div id="notes"></div></section>
</main>
<script>/*BUNDLE*/</script><script>
const [jobs,rows]=/*PAYLOAD*/
const $=x=>document.getElementById(x),draw=Room.studio()
let j,g,idx,plan,t=1,end,playing=false,custom=[7,1],last=0,notes=[]
try{notes=JSON.parse(localStorage.getItem('clean36-visual')||'[]')}catch{}
for(let i=0;i<9;i++)$('q').add(new Option('第 '+(1+Math.floor(i/3))+' 轮 · 序列 '+(1+i%3),i))
function select(key,i){
 for(const [k,x] of ['h','n','d','p'].entries())$(x).value=key[2*k+1]
 $('q').value=i
}
function paused(){playing=false;$('play').textContent='播放'}
function seek(s){
 t=Math.max(0,Math.min(s,end));$('time').value=t;$('clock').textContent=t.toFixed(2)+' s'
 $('phase').textContent=t>=end?(plan.safe?'安全送达':'净空不足'):t<=3?'观察清扫':t<5?'转向推车':t<7?'横移选道':t<plan.time?'等待':'推车通过'
 for(const l of [false,true])$(l?'l':'f').getContext('2d').drawImage(draw(j,t,l,-1,plan.pick,plan.time),0,0)
 if(t>=end)paused()
}
function button(where,text,action,cls=''){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;b.className=cls;$(where).append(b)
}
function refresh(){
 paused();idx=+$('q').value;g='H'+$('h').value+'N'+$('n').value+'D'+$('d').value+'P'+$('p').value
 j=jobs[g.slice(2)][idx]
 const matches=rows.filter(r=>r.group===g&&3*(r.round-1)+r.chain-1===idx)
 $('opt').disabled=!matches.some(r=>r.view==='limited')
 if($('opt').disabled&&$('mode').value==='limited')$('mode').value='oracle'
 for(const id of ['fscore','lscore']){
  const r=matches.find(r=>r.view[0]===id[0])
  $(id).textContent=r?'预测 '+r.pick+' 道 · '+r.time+' s · '+(r.safe?'安全':'占用'):'仅展示 · 未调用'
  $(id).className=r?(r.safe?'good':'bad'):'muted'
 }
 const mode=$('mode').value
 plan=mode==='manual'?{pick:custom[1],time:custom[0]}:matches.find(r=>r.view===mode)||{pick:j.winner,time:j.gold}
 plan.safe=j.valid.some(([s,k])=>s===plan.time&&k===plan.pick)
 end=plan.time+4
 if(!plan.safe)for(const b of j.bots){
  const x=[-.133,1.313][plan.pick-1],a=Room.position(b,plan.time,j.p)
  const velocity=Math.sign(Room.position(b,plan.time+.00001,j.p)-a)*4.82*b[1]
  if(Math.abs(x-a)<=.8)end=plan.time
  else for(const sign of [-1,1]){
   const s=plan.time+(x+sign*.8-a)/velocity
   if(s>=plan.time&&s<end&&Math.abs(Room.position(b,s,j.p)-x)<=.800001)end=s
  }
  for(let m=plan.time;m<end;m+=.005)if(Math.abs(Room.position(b,m,j.p)-x)<=.8){end=m;break}
 }
 $('time').max=end;$('scheme').textContent='当前方案　'+plan.pick+' 道 · '+plan.time+' 秒出发'
 $('record').href='review.html#'+g+'-'+idx
 $('summary').textContent='最早安全方案为 '+j.winner+' 道、第 '+j.gold+' 秒。'+(plan.safe?(plan.time===j.gold?'当前方案达到最早时刻。':'当前方案安全，晚 '+(plan.time-j.gold)+' 秒。'):'当前方案在 '+end.toFixed(2)+' 秒不满足净空要求。')
 $('points').replaceChildren()
 for(const [s,txt] of [[0,'初始'],[1,'1 s'],[2,'2 s'],[3,'观察结束'],[5,'选路'],[7,'就位'],[plan.time,'出发'],[end,'终点']])button('points',txt,()=>{paused();seek(s)})
 $('windows').replaceChildren()
 for(const k of [1,2]){
  const a=document.createElement('b');a.textContent=k===1?'I 左':'II 右';$('windows').append(a)
  for(let s=7;s<=15;s++){
   const free=j.valid.some(([u,v])=>u===s&&k===v)
   button('windows',s+' '+(free?'✓':'×'),()=>{custom=[s,k];$('mode').value='manual';refresh();seek(5)},(free?'free':'busy')+(plan.pick===k&&plan.time===s?' picked':''))
  }
 }
 seek(t)
}
function tick(now){if(!playing)return;const dt=Math.min(.25,(now-last)/1000);last=now;seek(t+dt);if(playing)requestAnimationFrame(tick)}
$('play').onclick=()=>{if(playing)return paused();if(t>=end)seek(0);playing=true;last=performance.now();$('play').textContent='暂停';requestAnimationFrame(tick)}
$('time').oninput=e=>{paused();seek(+e.target.value)}
for(const id of ['back','next'])$(id).onclick=()=>{paused();seek(t+(id==='back'?-.25:.25))}
for(const id of ['f','l'])$(id).ondblclick=()=>document.fullscreenElement?document.exitFullscreen():$(id).requestFullscreen()
for(const id of ['n','d','p','h','q','mode'])$(id).onchange=refresh
document.onkeydown=e=>{if(/SELECT|INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;const id={Space:'play',ArrowLeft:'back',ArrowRight:'next'}[e.code];if(id){e.preventDefault();$(id).click()}}
function list(){
 $('notes').replaceChildren()
 notes.forEach(o=>button('notes',o.g+' · '+(o.idx+1)+' · '+o.t.toFixed(2)+'s　'+o.text,()=>{select(o.g,o.idx);custom=o.custom;$('mode').value=o.mode;refresh();seek(o.t)}))
}
$('save').onclick=()=>{const text=$('note').value.trim();if(!text)return;notes.push({g,idx,t,custom,mode:$('mode').value,text});$('note').value='';list();try{localStorage.setItem('clean36-visual',JSON.stringify(notes))}catch{alert('请导出 JSON 以保存批注')}}
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:'application/json'}));a.download='36-L2-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const hash=location.hash.slice(1).split('-')
if(/^H[012]N[23]D[01]P[01]$/.test(hash[0]))select(hash[0],+hash[1])
if(['full','limited'].includes(hash[2]))$('mode').value=hash[2]
list();refresh()
</script></html>
