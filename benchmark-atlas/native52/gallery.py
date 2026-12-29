from pathlib import Path
import os,json,re,shutil
os.chdir(Path(__file__).resolve().parents[1])
data=json.loads(Path('native52/jobs.json').read_bytes())
rows=json.loads(Path('design52/variables52.json').read_bytes())
phase={r["scene"]:r for r in __import__('csv').DictReader(open("native52/phaseA/scenes.csv",encoding="utf-8-sig"))}
audit=json.loads(Path('native52/evidence/audit.json').read_bytes())
db={x['id']:{k:x[k] for k in ('images','valid','prompt')} for x in data['jobs']}
for x in db.values():x["images"]=[p if p.startswith("design52/") else "native52/"+p for p in x["images"]]
for m in json.loads(Path('native52/phaseA/measurements.json').read_bytes()).values():
 for item in m['after']:
  db[item['id']]['pixels']=[min(v['area'][j] for v in item['objects']) for j in range(5)]
release=Path('native52/phaseE2/r1/gallery.json')
if release.exists():
 for item in json.loads(release.read_bytes()):
  db[item['id']].update(item)
oven=Path('native52/phaseE3/oven/gallery.json')
if oven.exists():
 items=json.loads(oven.read_bytes())
 assert {x['id'] for x in items}=={k for k in db if k.startswith('01-')}
 for item in items: db[item['id']].update(item)
 row=next(r for r in rows if r['ID']=='01')
 row['P1 早期可见异常']='初始外形相同，随后割口随上色连续下沉'
 row['隐藏过程']='第 5 秒后，塌陷幅度越大，上色越慢'
 row['完整成功条件']='启动 3 秒后，选盘上色最深且在目标色带内'
e3=Path('native52/phaseE3/sites/gallery.json')
if e3.exists():
 items=json.loads(e3.read_bytes())
 assert {x['id'] for x in items}=={k for k in db if not k.startswith('01-')}
 for item in items:db[item['id']].update(item)
 for r in __import__('csv').DictReader(open(e3.with_name('scenes.csv'),encoding='utf-8-sig')):
  row=next(x for x in rows if x['ID']==r['id'])
  row['隐藏过程']=r['response']
assert all(len(x['pixels'])==5 for x in db.values())
b={r['scene']:r for r in __import__('csv').DictReader(open('native52/phaseB/scenes.csv',encoding='utf-8-sig'))}
results={r['scene']:r for r in __import__('csv').DictReader(open('native52/phaseC/scenes.csv',encoding='utf-8-sig'))}
for r in audit['scenes']:
 r['cexact']=results[r['scene']]['exact']
 r.update(phase[r['scene']]);r['bclear']=b[r['scene']]['clear']
assert len(db)==1872 and not audit['errors']
def cover(m):
    sid=m[2]
    return m[1]+db[sid+'-N3D1P0-0']['images'][2]+'?v=25'
extra="""
<style>
#exp{margin:22px 0;padding:18px 22px;background:#fff;border:1px solid #d5ded8;border-radius:12px}
#exp summary{cursor:pointer;font-weight:bold}#exp dl{display:grid;grid-template-columns:minmax(110px,22%) 1fr;gap:10px}
#exp dd{margin:0}#exp dt{color:#256d66}#sample{display:block;max-width:100%;width:900px;margin:auto;border-radius:8px}
#exp button[aria-pressed=true]{background:#164644;color:white}
#exp textarea{display:block;min-height:96px;width:100%}#exp details{margin:12px 0}#exp details p{padding:12px;background:#f5f5ec}
#xpSlider{flex:1;min-width:120px;accent-color:#197269}#exp select{max-width:100%}
#exp small{color:#446563}#exp .bar{margin:10px 0}
.card img{object-fit:cover}
</style>
<script>
(()=>{
const worlds=WORLDS,rows=ROWS,stats=STATS,review=REVIEW,el=id=>document.getElementById(id)
const key='atlas-native52-phase-a'
let notes={},timer
try{notes=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
el('grade').value='L2';el('grade').onchange()
const option=(v,t)=>'<option value="'+v+'">'+t+'</option>'
function detail(){
 clearInterval(timer)
 const sid=location.hash.slice(1,3),r=rows.find(x=>x.ID===sid),box=el('exp')
 box.innerHTML=''
 if(!r)return
 const l2=location.hash.endsWith('L2'),info=stats[+sid-1]
 box.innerHTML='<div class="bar"><strong>'+(l2?'原版场地 · Full 实验 · 36 题':'原版 L1')+'</strong><a href="#'+sid+(l2?'-L1':'-L2')+'">切换到 '+(l2?'L1':'L2')+'</a><a href="#original" id="jump">查看原版双视角</a></div>'
 el('jump').onclick=e=>{e.preventDefault();el('original').scrollIntoView()}
 if(!l2)return
 box.insertAdjacentHTML('beforeend','<div class="bar"><select aria-label="实验组" id="group">'+['N2D1P0','N2D1P1','N3D1P0','N3D1P1'].map(x=>option(x,x)).join('')+'</select><select aria-label="题目" id="trial">'+Array.from({length:9},(_,i)=>option(i,'第 '+(1+Math.floor(i/3))+' 轮 · 第 '+(1+i%3)+' 题')).join('')+'</select><button id="findSmall">下一处小目标</button><small>H1 · 同链保留观测与预测，不给答案</small></div><label><input type="checkbox" id="compare"> 并排查看原版同刻画面</label><span id="nativeTime"></span><div style="display:flex;align-items:center;gap:10px"><figure id="ref" hidden style="flex:1;min-width:0;margin:0"><img id="refImage" style="width:100%"><figcaption>原版 L2 · 对照</figcaption></figure><figure style="flex:1;min-width:0;margin:0"><a id="zoom" target="_blank"><img id="sample" alt="冻结的全景输入"></a><figcaption>实验 Full · 实际输入</figcaption></figure></div><nav class="bar" id="steps"><button id="loop">播放</button><input aria-label="实验时间线" type="range" min="0" max="4" step="1" value="0" id="xpSlider"></nav><div id="anno"></div><details><summary>模型收到的任务文字</summary><p id="instruction"></p></details><details><summary>研究者验收记录和可行解</summary><p id="solution"></p></details><details><summary>原设计清单（实际场地以原版为准）</summary><dl></dl></details>')
 for(const k of ['观察线索','隐藏过程','N2 → N3','D1 逐题抽样','P0 常规演化','P1 早期可见异常','遮挡位置','最早选择与计时动作','完整成功条件']){
 for(const [tag,t] of [['dt',k],['dd',r[k]]]){const e=document.createElement(tag);e.textContent=t;box.querySelector('dl').append(e)}
 }
 el('nativeTime').insertAdjacentHTML('afterend','<p>Full v2.5 · '+info.revision+' · '+(info.full_changed==='1'?'实验 Full 已调整，原版对照保留原机位':'原机位')+' · 关键特征「'+info.feature+'」 · '+info.clear+' / 36 题 A 无预警 · '+info.bclear+' / 36 题 B 未检出异常 · '+info.cexact+' / 36 题 C 最早联合命中　<a target="_blank" href="native52/phaseC/review.html#'+sid+'">C 图像求解 ↗</a>　<a target="_blank" href="native52/phaseA/review.html#'+sid+'">A 前后对照 ↗</a>　<a target="_blank" href="native52/phaseB/review.html#'+sid+'">B 逐题检查 ↗</a>　<a target="_blank" href="native52/phaseD/review.html#'+sid+'">D 双视角配对与修正记录 ↗</a></p>')
 el('nativeTime').insertAdjacentHTML('beforebegin','<p><a id="e1Link" href="native52/phaseE1/review.html#'+sid+'">E1 · 查看本场 L2 同刻 Full / Limited 与逐题核验 ↗</a></p>')
 el('compare').onchange=()=>{el('ref').hidden=!el('compare').checked;draw()}
 let idx=0,anchor
 const candidates=Object.keys(worlds).filter(k=>k.startsWith(sid+'-')).flatMap(k=>worlds[k].pixels.map((v,j)=>[k,j,v]).filter(a=>a[2]<256))
 el('findSmall').hidden=!candidates.length
 el('findSmall').onclick=()=>{
  stop()
  const cur=sid+'-'+el('group').value+'-'+el('trial').value
  const [k,j]=candidates[(1+candidates.findIndex(a=>a[0]===cur&&a[1]===idx))%candidates.length]
  el('group').value=k.split('-')[1];el('trial').value=k.split('-')[2];idx=j;draw()
 }
 const times=[0,1,2,3,5]
 function stop(){clearInterval(timer);timer=null;el('loop').textContent='播放'}
 function draw(){
 const id=sid+'-'+el('group').value+'-'+el('trial').value,w=worlds[id]
 el('e1Link').href='native52/phaseE1/review.html#'+id+'@'+idx
 el('refImage').src='native52/baseline/'+sid+'/full'+idx+'.png'
 el('nativeTime').textContent='　实验 '+times[idx]+' 秒 · 原版采样 '+[0,.25,.75,1,sid==='41'?2:sid==='50'?4:3][idx]+' 秒'+(w.pixels[idx]<256?'　· 小目标复核，最小关键特征  '+w.pixels[idx]+' 像素':'')
 el('zoom').href=el('sample').src=w.images[idx]+'?v=25';el('xpSlider').value=idx
 for(const b of el('steps').querySelectorAll('[data-frame]'))b.setAttribute('aria-pressed',+b.value===idx)
 el('instruction').textContent=w.prompt.join(' ')
 el('solution').textContent='可行的方案号和启动秒数为 '+w.valid.map(([t,k])=>k+' @ '+t+'s').join('、')+'。全场景共检查 '+info.branches+' 个方案与时间组合。P0 / P1 各 9 对中，最早首选或时刻不相交的分别有 '+info.p0+' / '+info.p1+' 对。全部 36 题通过机器人位姿、镜头固定、恢复和 Full 整组像素下限检查，其中 '+info.review+' 题有整组小目标。'+(el('findSmall').hidden?'':'可按关键特征面积定位小目标。')+'当前为开环预测。阶段 D 的末帧配对与单帧反例分开记录，尚未完成双视角历史认证。'
 anchor=id+'@'+times[idx]
 if(review){el('xpNote').value=notes[anchor]||'';el('xpStatus').textContent=anchor+' 秒 · 批注 '+Object.keys(notes).length+' 条'}
 }
 if(review){
 el('anno').innerHTML='<textarea id="xpNote" placeholder="记录当前实验帧的问题"></textarea><div class="bar"><button id="xpSave">导出实验批注</button><small id="xpStatus"></small></div>'
 el('xpNote').onfocus=stop
 el('xpNote').oninput=e=>{if(e.target.value.trim())notes[anchor]=e.target.value;else delete notes[anchor];try{localStorage.setItem(key,JSON.stringify(notes));el('xpStatus').textContent='已本机保存 '+Object.keys(notes).length+' 条'}catch{el('xpStatus').textContent='请导出后关闭页面'}}
 el('xpSave').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:key,notes},null,2)],{type:'application/json'}));a.download='atlas52-full-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 }
 times.forEach((s,i)=>{const b=document.createElement('button');b.dataset.frame=i;b.value=i;b.textContent=s+' 秒';b.onclick=()=>{stop();idx=i;draw()};el('steps').append(b)})
 el('loop').onclick=()=>{if(timer){stop();return}el('loop').textContent='暂停';timer=setInterval(()=>{idx=(idx+1)%5;draw()},900)}
 el('xpSlider').oninput=e=>{stop();idx=+e.target.value;draw()}
 el('trial').onchange=el('group').onchange=()=>{stop();draw()};draw()
}
window.addEventListener('hashchange',detail);detail()
})()
</script>
"""
for review in [False,True]:
 suffix='-review' if review else ''
 html=Path(f'collection/gallery{suffix}.html').read_text()
 html=re.sub(r'(<a class="card" [^>]+data-grade="L2" href="#(\d\d)-L2"><img [^>]+src=")[^"]+',cover,html)
 assert html.count('src="native52/frames/')+html.count('src="native52/phaseE2/r1/base/')+html.count('src="native52/phaseE3/oven/base/')+html.count('src="native52/phaseE3/sites/base/')==52
 html=html.replace('<h1>场景图库</h1>','<h1>52 场景 · 原版场地 Full 实验图库 v2.5</h1><p>每场 4 组 × 9 题，共 1,872 题。L2 卡片展示三对象实验图。进入后可切组、逐帧查看输入，下方保留原版双视角时间线。</p>').replace('<p id="goal"></p>','<p id="goal"></p><div id="exp"></div><h2 id="original">原版关卡 · 双视角回放</h2>').replace('<title>场景图库','<title>52 场景 Full 实验图库')
 html=html.replace('</h1>','</h1><p><a href="native52/phaseD/review.html">阶段 D · 52 场地双视角配对与原 20 个反例复查 ↗</a>　<a href="native52/phaseE1/review.html">E1 · Limited 纯图像逐题核验（仅 L2） ↗</a></p>',1)
 if release.exists():
  html=html.replace('</h1>','</h1><p><a href="native52/phaseE2/r1/review.html">E2 R1 · 同题异常运动对照 · 52 场</a>　<a href="native52/phaseE2/r1/scenes.csv">逐场结果</a></p>',1).replace('实验图库 v2.5','实验图库 E2 R1')
 script=extra.replace('WORLDS',json.dumps(db,ensure_ascii=False)).replace('ROWS',json.dumps(rows,ensure_ascii=False)).replace('STATS',json.dumps(audit['scenes'],ensure_ascii=False)).replace('REVIEW',json.dumps(review))
 if release.exists():
  script=script.replace('Full v2.5 · ','原验收档案 v2.5 · ').replace('<a id="e1Link"','<a id="r1Link" target="_blank">E2 R1 · 同题四画面对照 ↗</a>　<a id="e1Link"').replace('E1 · 查看本场','E1 原档 · 查看本场').replace(" el('e1Link').href="," el('r1Link').href='native52/phaseE2/r1/review.html#'+sid+'-'+((el('group').value[1]==='3'?9:0)+Number(el('trial').value))\n el('e1Link').href=").replace('?v=25','?v=E2R1')
 if oven.exists():
  html=html.replace('</h1>','</h1><p><a href="native52/phaseE3/oven/review.html">01 · E3 烤箱取餐 · 18 对双视角与取盘时间窗 ↗</a></p>',1)
  script=script.replace(" el('e1Link').href=", """ if(sid==='01'){
   el('r1Link').href=el('r1Link').href.replace('phaseE2/r1/','phaseE3/oven/')
   el('r1Link').textContent='01 · E3 同题双视角与取盘时间窗 ↗'
 }
 el('e1Link').href=""").replace(" anchor=id+", """ if(sid==='01'){
   el('solution').textContent='E3 · 可行盘号与启动秒数　'+w.valid.map(([t,k])=>k+' @ '+t+'s').join('、')+'。18 对均无共同成功动作。Full 与 Limited 各通过 36 道主测和 20 道诊断。'
 }
 anchor=id+""")
 if e3.exists():
  html=html.replace('实验图库 E2 R1','实验图库 E3 R3').replace('</h1>','</h1><p><a href="native52/phaseE3/sites/review.html">E3 R3 · 52 场地 · 936 对双视角与全部成功动作 ↗</a></p>',1)
  script=script.replace(" if(sid==='01'){\n   el('r1Link')"," if(sid!=='01'){\n   el('r1Link').href=el('r1Link').href.replace('phaseE2/r1/','phaseE3/sites/')\n   el('r1Link').textContent='E3 · 同题四画面与动作窗口 ↗'\n }else{\n   el('r1Link')").replace(" if(sid==='01'){\n   el('solution')"," {\n   el('solution')").replace('?v=E2R1','?v=E3')
 r4='native52/phaseE3/r4/test/summary.html'
 if Path(r4).is_file():
  html=html.replace('</h1>',f'</h1><p><a href="{r4}">R4 独立种子盲测 · 双视角与验收结果 ↗</a>　<a href="native52/phaseE3/r4/counterexamples/index.html">R3 反例与处置记录 ↗</a></p>',1)
  script=script.replace('<a id="r1Link"', '<a id="r4Link" target="_blank">R4 独立种子复核 ↗</a>　<a id="r1Link"').replace(" el('e1Link').href=", " el('r4Link').href='"+r4+"#'+sid+'-'+el('group').value[1]+'-'+el('trial').value\n el('e1Link').href=")
 r5='native52/phaseE3/r5/test/summary.html'
 if Path(r5).is_file():
  html=html.replace('</h1>',f'</h1><p><a href="{r5}">R5 新种子盲测 · 七阶段验收与双视角回放 ↗</a>　<a href="native52/phaseE3/r5/replay.csv">R4 反例回归 ↗</a></p>',1)
  script=script.replace('<a id="r4Link"', '<a id="r5Link" target="_blank">R5 新种子同组回放 ↗</a>　<a id="r4Link"').replace(" el('r4Link').href=", " el('r5Link').href='"+r5+"#'+sid+'-'+el('group').value[1]+'-'+el('trial').value\n el('r4Link').href=")
 r6='native52/phaseE3/r6/test/summary.html'
 if Path(r6).is_file():
  html=html.replace('</h1>',f'</h1><p><a href="{r6}">R6 · 7 场新种子盲测 ↗</a>　<a href="native52/phaseE3/r6/reg/summary.html">R6 · 原图回归 ↗</a></p>',1)
  script=script.replace('<a id="r5Link"', '<a id="r6Link" target="_blank" hidden>R6 新种子同组回放 ↗</a>　<a id="r5Link"').replace(" el('r5Link').href=", " el('r6Link').hidden=!['02','20','28','32','49','50','52'].includes(sid)\n el('r6Link').href='"+r6+"#'+sid+'-'+el('group').value[1]+'-'+el('trial').value\n el('r5Link').href=")
 e4b='native52/phaseE3/e4b/test/summary.html'
 if Path(e4b).is_file():
  html=html.replace('</h1>',f'</h1><p><a href="{e4b}">E4b · 52 场独立复验 ↗</a>　<a href="native52/phaseE3/e4/test/summary.html">E4 原始留出集 ↗</a></p>',1)
  script=script.replace('<a id="r6Link"', '<a id="e4bLink" target="_blank">E4b 新种子同组回放 ↗</a>　<a id="r6Link"').replace(" el('r6Link').hidden=", " el('e4bLink').href='"+e4b+"#'+sid+'-'+el('group').value[1]+'-'+el('trial').value\n el('r6Link').hidden=")
 latest='native52/phaseE3/e4b/current/summary.html'
 if Path(latest).is_file():
  html=html.replace('</h1>',f'</h1><p><a href="{latest}">E4 分场最新复验 · 含各批次来源 ↗</a></p>',1)
  script=script.replace('<a id="e4bLink"', '<a id="currentLink" target="_blank">E4 最新分场回放 ↗</a>　<a id="e4bLink"').replace(" el('e4bLink').href=", " el('currentLink').href='"+latest+"#'+sid+'-'+el('group').value[1]+'-'+el('trial').value\n el('e4bLink').href=")
 Path(f'gallery-52{suffix}.html').write_text(html.replace('</html>',script+'</html>'))
