from pathlib import Path
import os,json
os.chdir(Path(__file__).resolve().parents[1])
html=Path('collection/gallery.html').read_text()
rows=json.loads(Path('design52/variables52.json').read_text())
assert len(rows)==52 and html.count('class="card"')==104
html=html.replace('场景图库 · 浏览版','52 场景 · Full 实验图库').replace('<h1>场景图库</h1>','<h1>52 场景图库</h1><p>默认展示 L2。进入关卡可查看原版双视角回放、变量设计和已冻结的 Full 输入。</p>').replace('<output id="count">','<select id="scope" aria-label="实验范围"><option value="">所有场景</option><option value="full">本次 Full · 3 个场景</option><option value="plan">待实现变体 · 49 个场景</option></select><output id="count">')
html=html.replace('<p id="goal"></p>','<p id="goal"></p><div id="research"></div><h2>原版场景回放</h2>')
extra=r"""
<style>
#research{margin:22px 0;padding:18px 22px;background:#fff;border:1px solid #d5ded8;border-radius:12px}
#research summary{cursor:pointer;font-weight:bold}#research dl{display:grid;grid-template-columns:minmax(110px,22%) 1fr;gap:10px}
#research dd{margin:0}#research dt{color:#256d66}#sample{display:block;max-width:100%;width:860px;margin:auto;border-radius:8px}
.tag{display:block;padding:8px 16px;background:#eef1ed;font-size:14px;color:#48625e}.live{background:#164644;color:#fff1cb}
#research button[aria-pressed=true]{background:#164644;color:white}
</style>
<script>
(()=>{
const rows=DATA, el=id=>document.getElementById(id), active=['01','27','36']
const status=id=>id==='01'?'Full · 原版双盘':active.includes(id)?'Full · 4 组实验变体':'原版回放 · 新变量待实现'
for(const a of document.querySelectorAll('.card')){
 const id=a.hash.slice(1,3),tag=document.createElement('span')
 tag.className='tag'+(active.includes(id)&&a.dataset.grade==='L2'?' live':'')
 tag.textContent=a.dataset.grade==='L2'?status(id):'原版 L1'
 a.append(tag)
}
const filter=el('grade').onchange
function update(){
 filter();let n=0
 for(const a of document.querySelectorAll('.card')){
 const scope=el('scope').value
 if(scope&&active.includes(a.hash.slice(1,3))!==(scope==='full'))a.hidden=true
 if(!a.hidden)n++
 }
 el('count').textContent=n+' 关'
}
el('grade').value='L2'
el('scope').onchange=el('grade').onchange=el('theme').onchange=el('search').oninput=update
update()
const option=(v,t)=>'<option value="'+v+'">'+t+'</option>'
function detail(){
 const id=location.hash.slice(1,3),r=rows.find(x=>x.ID===id),box=el('research')
 if(!r)return
 const l2=location.hash.endsWith('L2')
 box.innerHTML='<div class="bar"><strong>'+(l2?status(id):'原版 L1')+'</strong><a href="#'+id+(l2?'-L1':'-L2')+'">切换到 '+(l2?'L1':'L2')+'</a></div>'
 if(!l2)return
 box.insertAdjacentHTML('beforeend','<details '+(active.includes(id)?'':'open')+'><summary>L2 变量设计 · 规划内容</summary><dl></dl></details>')
 for(const k of ['观察线索','隐藏过程','N2 → N3','D1 逐题抽样','P0 常规演化','P1 早期可见异常','遮挡位置','最早选择与计时动作','完整成功条件']){
 for(const [tag,t] of [['dt',k],['dd',r[k]]]){const e=document.createElement(tag);e.textContent=t;box.querySelector('dl').append(e)}
 }
 if(!active.includes(id))return
 const oven=id==='01',times=oven?[0,1,2,3]:[0,1,2,3,5]
 box.insertAdjacentHTML('beforeend','<div class="bar"><b>Full 实际输入</b><select aria-label="实验组" id="group">'+(oven?option('native','原版双盘'):['N2D1P0','N2D1P1','N3D1P0','N3D1P1'].map(x=>option(x,x)).join(''))+'</select><select aria-label="题目" id="trial">'+Array.from({length:9},(_,i)=>option(i,'第 '+(1+Math.floor(i/3))+' 轮 · 第 '+(1+i%3)+' 题')).join('')+'</select></div><img id="sample" alt="冻结的全景输入"><div class="bar" id="steps"></div>')
 let t=0
 function draw(){
 const i=+el('trial').value
 el('sample').src=oven?'full-transfer/oven/'+[0,3,2,7,4,5,6,1,0][i]+'-'+t+'.png':'design52/frozen/'+id+'/full/'+el('group').value+'/'+i+'/'+t+'.png'
 for(const b of el('steps').children)b.setAttribute('aria-pressed',+b.value===t)
 }
 for(const s of times){const b=document.createElement('button');b.value=s;b.textContent=s+' 秒';b.onclick=()=>{t=s;draw()};el('steps').append(b)}
 el('trial').onchange=el('group').onchange=draw;draw()
}
window.addEventListener('hashchange',detail);detail()
})()
</script>
"""
Path('gallery-52.html').write_text(html.replace('</html>',extra.replace('DATA',json.dumps(rows,ensure_ascii=False).replace('</','<\\/'))+'</html>'))
