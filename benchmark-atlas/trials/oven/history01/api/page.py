from pathlib import Path
import json
read=lambda p:json.loads(Path(p).read_text())
d=read('scores.json')
for r in d['results']:
 p=Path(r['id']);tr=read(p/'trace.json')
 r['frames']=[]
 for i,f in enumerate(tr['frames']):
  x=dict(file=f['file'],label=f['label'])
  t=int(Path(f['file']).stem)
  if (p/f'{t}.response.json').exists():
   req=read(p/f'{t}.request.json');res=read(p/f'{t}.response.json')
   x.update(question=req['question'],answer=res['answer'],latency=round(res['elapsed'],1),prompt=req['prompt'])
  r['frames'].append(x)
Path('review.html').write_text('''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>01 · 分段加热 · API 试测</title>
<style>body{background:#f8f6ee;font:16px/1.6 system-ui;color:#183934;margin:2% auto;width:94%;max-width:1200px}button,select{font:inherit;border:1px solid #a3b8b5;background:white;border-radius:6px;padding:5px 10px;color:inherit;cursor:pointer}button.on{background:#225553;color:white}#timeline{display:flex;flex-wrap:wrap;gap:5px}section{display:grid;grid-template-columns:1.3fr 1fr;gap:18px;background:#103432;color:#faf7ee;padding:16px;margin:16px 0}img{max-width:100%}#frame{width:100%}section a{color:#b5e3df}table{border-collapse:collapse;width:100%;margin:15px 0}td,th{text-align:left;border-bottom:1px solid #bacdc5;padding:4px}strong{color:#ffbd7b}a{color:#12615b}@media(max-width:780px){section{grid-template-columns:1fr}body{font-size:14px}}</style>
<h2>01　/　分段加热 · 模型闭环验证</h2><p id=summary></p>
<table><thead><tr><th>条件</th><th>成功</th><th>正确选盘</th><th>失败分布</th><th>成功种子</th></tr></thead><tbody id=stats></tbody></table>
<select id=pick></select> <button id=swap>同种子切换机位</button>
<p id=outcome></p><div id=timeline></div>
<section><div><img id=frame><div id=label></div></div><div><img src="gold.png" alt="金黄色参考"><p id=question></p><strong id=answer></strong><p id=links></p></div></section>
<details><summary>本轮公开任务说明</summary><p id=prompt></p></details>
<p>上方为动作边界，点击秒数查看当时输入。每次询问同时传入色样和从开局至该时刻的全部单机位图片。末帧只用于评分。不同视角独立做决定，切换后动作历史可能不同。正确盘和时间窗仅在本页展示。</p><a href="scores.csv">逐条评分</a>　<a href="../pair.html">认证配对</a>　<a href="../review.html">纯图像求解器</a>
<script>const D='''+json.dumps(d,ensure_ascii=False).replace('</','<\\/')+'''
const $=x=>document.getElementById(x),rows=D.results,s=D.summary
$('summary').textContent='DMXAPI · gpt-6.2-sol · low　｜　'+s.episodes+' 条轨迹　·　'+s.requests+' 次响应　·　¥'+s.cost+'　·　'+s.frames+' 帧通过认证记录比对'
for(const [l,v,n,k,c,ok] of D.stats){
 let row=$('stats').insertRow()
 for(const txt of ['L'+l+' '+v,ok.length+'/'+n,l===1?'固定左盘':k+'/'+n,Object.entries(c).filter(([x])=>x!=='成功').map(([x,y])=>x+' '+y).join('，')||'—',ok.join('、')||'—'])row.insertCell().textContent=txt
}
for(const r of rows)$('pick').add(new Option('L'+r.level+'　种子 '+r.seed+'　'+r.view+'　'+r.reason,r.id))
let r,i
function draw(j){
 i=j;const f=r.frames[i],t=f.file.split('.')[0]
 $('frame').src=r.id+'/'+f.file;$('label').textContent=f.label
 $('question').textContent=f.question||(i===r.frames.length-1?'终局画面，仅用于评分':'固定流程，无需请求模型')
 $('answer').textContent=f.answer?f.answer+'　·　请求耗时 '+f.latency+' 秒　·　仿真暂停':''
 $('links').innerHTML=f.answer?'<a href="'+r.id+'/'+t+'.request.json">输入记录</a>　<a href="'+r.id+'/'+t+'.response.json">模型回包</a>':''
 Array.from($('timeline').children).forEach((b,k)=>b.classList.toggle('on',k===i))
}
function load(t){
 r=rows.find(x=>x.id===$('pick').value)
 $('outcome').textContent='评分依据　'+r.expected+'盘　'+r.window+' 秒出发　｜　实际　'+r.actual+'盘　'+(r.take??'未')+' 秒出发　·　'+r.reason
 $('prompt').textContent=r.frames.find(f=>f.prompt)?.prompt||''
 $('timeline').replaceChildren()
 r.frames.forEach((f,j)=>{let b=document.createElement('button');b.textContent=f.file.split('.')[0]+' s '+(f.answer||'');b.onclick=()=>draw(j);$('timeline').appendChild(b)})
 let target=r.frames.findIndex(f=>f.file===t);draw(target>=0?target:Math.max(0,r.frames.findIndex(f=>f.answer)))
}
$('pick').onchange=()=>load();$('swap').onclick=()=>{let t=r.frames[i].file;$('pick').value=rows.find(x=>x.level===r.level&&x.seed===r.seed&&x.view!==r.view).id;load(t)}
load()</script>''')
