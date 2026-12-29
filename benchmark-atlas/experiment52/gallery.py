from pathlib import Path
import os,json,re,shutil
os.chdir(Path(__file__).resolve().parents[1])
data=json.loads(Path('experiment52/jobs.json').read_bytes())
rows=json.loads(Path('design52/variables52.json').read_bytes())
audit=json.loads(Path('experiment52/evidence/audit.json').read_bytes())
db={x['id']:{k:x[k] for k in ('images','valid','prompt')} for x in data['jobs']}
for x in db.values():x["images"]=[p if p.startswith("design52/") else "experiment52/"+p for p in x["images"]]
assert len(db)==1872 and not audit['errors']
def cover(m):
    sid=m[2]
    return m[1]+db[sid+'-N3D1P0-0']['images'][2]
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
const key='atlas-exp52-1'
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
 box.innerHTML='<div class="bar"><strong>'+(l2?'Full 实验版 · 36 题':'原版 L1')+'</strong><a href="#'+sid+(l2?'-L1':'-L2')+'">切换到 '+(l2?'L1':'L2')+'</a><a href="#original" id="jump">查看原版双视角</a></div>'
 el('jump').onclick=e=>{e.preventDefault();el('original').scrollIntoView()}
 if(!l2)return
 box.insertAdjacentHTML('beforeend','<div class="bar"><select aria-label="实验组" id="group">'+['N2D1P0','N2D1P1','N3D1P0','N3D1P1'].map(x=>option(x,x)).join('')+'</select><select aria-label="题目" id="trial">'+Array.from({length:9},(_,i)=>option(i,'第 '+(1+Math.floor(i/3))+' 轮 · 第 '+(1+i%3)+' 题')).join('')+'</select><small>H1 · 同链保留观测与预测，不给答案</small></div><a id="zoom" target="_blank"><img id="sample" alt="冻结的全景输入"></a><nav class="bar" id="steps"><button id="loop">播放</button><input aria-label="实验时间线" type="range" min="0" max="4" step="1" value="0" id="xpSlider"></nav><div id="anno"></div><details><summary>模型收到的任务文字</summary><p id="instruction"></p></details><details><summary>研究者验收记录和可行解</summary><p id="solution"></p></details><details><summary>变量设计原文</summary><dl></dl></details>')
 for(const k of ['观察线索','隐藏过程','N2 → N3','D1 逐题抽样','P0 常规演化','P1 早期可见异常','遮挡位置','最早选择与计时动作','完整成功条件']){
 for(const [tag,t] of [['dt',k],['dd',r[k]]]){const e=document.createElement(tag);e.textContent=t;box.querySelector('dl').append(e)}
 }
 let idx=0,anchor
 const times=[0,1,2,3,5]
 function stop(){clearInterval(timer);timer=null;el('loop').textContent='播放'}
 function draw(){
 const id=sid+'-'+el('group').value+'-'+el('trial').value,w=worlds[id]
 el('zoom').href=el('sample').src=w.images[idx];el('xpSlider').value=idx
 for(const b of el('steps').querySelectorAll('[data-frame]'))b.setAttribute('aria-pressed',+b.value===idx)
 el('instruction').textContent=w.prompt.join(' ')
 el('solution').textContent='可行的方案号和启动秒数为 '+w.valid.map(([t,k])=>k+' @ '+t+'s').join('、')+'。全场景共检查 '+info.branches+' 个方案与时间组合。P0 / P1 各 9 对中，最早首选或时刻不相交的分别有 '+info.p0+' / '+info.p1+' 对。当前为开环预测，未认证历史必要性。'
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
 assert html.count('src="experiment52/frames/')==50
 html=html.replace('<h1>场景图库</h1>','<h1>52 场景 · Full 实验图库</h1><p>每场 4 组 × 9 题，共 1,872 题。L2 卡片展示三对象实验图。进入后可切组、逐帧查看输入，下方保留原版双视角时间线。</p>').replace('<p id="goal"></p>','<p id="goal"></p><div id="exp"></div><h2 id="original">原版关卡 · 双视角回放</h2>').replace('<title>场景图库','<title>52 场景 Full 实验图库')
 script=extra.replace('WORLDS',json.dumps(db,ensure_ascii=False)).replace('ROWS',json.dumps(rows,ensure_ascii=False)).replace('STATS',json.dumps(audit['scenes'],ensure_ascii=False)).replace('REVIEW',json.dumps(review))
 Path(f'gallery-52{suffix}.html').write_text(html.replace('</html>',script+'</html>'))
