from pathlib import Path
import json
data=[json.loads(Path(f'audit/L{i}-certification.json').read_text()) for i in (1,2)]
assert all(c['eligibility']=='VISUAL_VALIDATED' for c in data)
Path('pair.html').write_text('''<!doctype html><meta charset=utf-8><title>01 · 配对检查</title>
<style>body{font:16px/1.6 system-ui;color:#183a39;background:#f6f4ed;margin:3% auto;width:94%;max-width:1200px}
button,select{font:inherit;padding:7px 14px;background:white;border:1px solid #b2c3bf;border-radius:5px;color:inherit;cursor:pointer}button.active{color:white;background:#1a5352}section{display:grid;grid-template-columns:1fr 1fr;gap:10px}img{width:100%;display:block}article{background:#143737;color:white;padding:10px}a{color:#196b6a}strong{color:#99501c}</style>
<h2>01　/　分段加热　·　配对审阅</h2>
<select id="lev"><option value="1">L1　选时</option><option value="2">L2　选盘与选时</option></select>
<select id="eye"><option value="limited">Limited</option><option value="full">Full</option></select>
<span id="times"></span><p id="result"></p>
<section><article>种子 0<img id="left"></article><article>种子 1<img id="right"></article></section>
<p id="desc"></p><p>第 0、3 秒两图相同。第 1、2 秒可分辨这一对。第 5 秒刚完成转身，尚未选盘。L2 选盘后两条成功轨迹分叉，同前缀比较见证书。</p>
<p>按每级 8 个世界等权计算，任取一个固定可见时刻，单帧最优成绩均为 4/8。若事先只给种子 0、1 两个候选，中间一帧就可区分，不能用这一对单独证明多帧必要性。</p>
<a href="review.html">逐动作回放</a>　<a href="audit/L1-certification.json">L1 证书</a>　<a href="audit/L2-certification.json">L2 证书</a>
<script>const cert='''+json.dumps(data)+''';let t=1
const $=id=>document.getElementById(id)
for(const u of [0,1,2,3,5]){const b=document.createElement('button');b.textContent=u+' 秒';b.onclick=()=>{t=u;draw()};$('times').append(b)}
function draw(){let l=$('lev').value,v=$('eye').value,c=cert[l-1]
for(let i=0;i<2;i++)$(i?'right':'left').src='runs/'+l+'-'+i+'-'+v+'/'+t+'.png'
for(const b of document.querySelectorAll('button'))b.classList.toggle('active',parseInt(b.textContent)===t)
$('result').textContent=t<=3?(v==='limited'?'通道差超过 10 的像素数　'+c.historyDifference[t]:'Full　观察阶段'):(v==='limited'?'遮挡后图像逐字节相同':'Full　面包仍可见')
$('desc').textContent=l==1?'L1　两者都取左盘，成功出发时间分别为 7–8 秒、13–16 秒。':'L2　均须在 7–8 秒出发，种子 0 取左盘，种子 1 取右盘。'}
$('lev').onchange=$('eye').onchange=draw;draw()</script>''')
