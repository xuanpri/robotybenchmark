from pathlib import Path
import json,base64,html
from decimal import Decimal
load=lambda f:json.loads(Path(f).read_text())
scores=load('scores.json')
checks=load('checks.json')
calls=[load(f) for f in sorted(Path('api').glob('*.json'))]
cost=sum(Decimal(x['usage']['cost'][1:]) for x in calls)
pics={}
for x in scores:
 for t in [0,1,3,4,5]:
  key=f"{x['l']}-{x['s']}-{x['k']}-{t}-{x['v']}"
  pics[key]=1
 for kind in ['model','valid']:
  for eye in [0,1]:pics[f"{x['id']}-{kind}-{eye}"]=1
for k in pics:pics[k]='data:image/png;base64,'+base64.b64encode(Path('images/'+k+'.png').read_bytes()).decode()
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>01 烤箱取餐 · 双视角试测</title>
<style>
*{box-sizing:border-box}body{background:#f5f4ed;color:#163d3b;font:16px/1.65 system-ui;margin:0}main{max-width:1120px;margin:auto;padding:24px}h1,h2,p{margin:8px 0}small{color:#607471}article{background:white;padding:18px;border-radius:12px;margin-top:18px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}img{width:100%;display:block;border-radius:6px}button,select{border:1px solid #bdc9bd;border-radius:7px;padding:9px 15px;margin:5px;background:white;color:inherit;font-size:16px;cursor:pointer}.on{background:#124643;color:white}table{width:100%;border-collapse:collapse}th,td{padding:8px;text-align:left;border-bottom:1px solid #ddd}td:last-child{color:#994222}pre{white-space:pre-wrap}a{color:#076960}@media(max-width:700px){.pair{display:block}main{padding:9px}article{padding:10px}table{font-size:13px}th,td{padding:3px}}</style>
<main><small>OUT-OF-VIEW　 /　01　 /　DMXAPI · gpt-6.2-sol</small>
<h1>烤箱取餐 · 两个视角都取晚了</h1>
<p>Full 0/4　·　Limited 0/4　·　12 次有效响应　·　接口回报合计 ¥COST</p>
<p>每个等级仅试一对开发世界。L2 两个世界都要求右盘，四次选择都对，无法据此判断换盘能力。</p>
<article><h2>模型看到了什么</h2><div id="world"></div><div id="ticks"></div>
<div class="pair"><div>Full<img id="f"></div><div>Limited<img id="l"></div></div>
<p id="desc"></p><small>两列属于独立请求。选盘用 0、1、3 秒的画面，定时再加 4、5 秒。下方终帧仅供复核。</small>
<table><thead><tr><th>视角</th><th>选盘</th><th>成功出发窗口</th><th>模型出发</th><th>取出</th><th>晚于最迟</th></tr></thead><tbody id="rows"></tbody></table>
<h2>取出时的对照</h2><select id="trial"><option>Full</option><option>Limited</option></select> 试次　<select id="eye"><option>第一人称</option><option>全景</option></select> 结果镜头
<div class="pair"><div>模型实际结果<img id="bad"></div><div>同世界最早成功取盘<img id="ok"></div></div>
<details><summary>模型提示与原始回答</summary><pre id="prompt"></pre></details></article>
<article><h2>验证结论</h2>CHECKS
<p>每条分支按 4 Hz 检查。Full 目标共计至少 32 像素，单目标至少 12 像素。Limited 在准备结束至提交前必须看不见目标，取出过程中允许再次看见。</p>
<p>两级均没有覆盖 8 个种子的固定成功序列。仅第 1 秒的图像指纹就能在已知开发集查表选对时机，尚不能证明需要多帧推理。L2 选定配对的早期帧存在微小差异，通道差超过 10 的像素为 0，未达到 16 像素门槛。</p>
<p>本轮没有提供目标色样或标定示例。第 5 秒一次确定出发时间，由 runner 逐秒执行等待，再花 3 秒取出。未测试等待时根据新图重新决策。终帧可见面包，部分第一人称画面裁掉了盘沿。失败使用 runner 通用标签 collision，本次对应上色超过窗口。</p></article></main>
<script>
const scores=SCORES,images=PICS,calls=CALLS,$=k=>document.getElementById(k)
let i=0,t=1
function buttons(id,names,selected,fn){$(id).replaceChildren(...names.map(([v,n])=>{let b=document.createElement('button');b.textContent=n;b.className=v===selected?'on':'';b.onclick=()=>{fn(v);draw()};return b}))}
function draw(){
 buttons('world',scores.flatMap((x,j)=>j%2?[]:[[j,'L'+x.l+' · 种子 '+x.s]]),i,v=>i=v)
 buttons('ticks',[0,1,3,4,5].map(x=>[x,x+' 秒']),t,v=>t=v)
 let pair=scores.slice(i,i+2)
 $('rows').innerHTML=pair.map((x,j)=>{
 $(j?'l':'f').src=images[[x.l,x.s,x.k,t,x.v].join('-')]
 let times=x.wins.map(v=>+v.split('@')[1]),end=Math.max(...times)
 return '<tr>'+[x.v,x.k?'右':'左',Math.min(...times)+'–'+end,x.t,x.end,(x.t-end)+' 秒'].map(v=>'<td>'+v+'</td>').join('')+'</tr>'}).join('')
 let x=pair[$('trial').selectedIndex],eye=1-$('eye').selectedIndex
 $('desc').textContent=({0:'初始观察',1:'观察一秒后',3:'抵达备餐台',4:'领取手套后',5:'首次允许出发'})[t]
 $('bad').src=images[x.id+'-model-'+eye];$('ok').src=images[x.id+'-valid-'+eye]
 $('prompt').textContent=x.records.map(id=>{let a=calls.find(c=>c.id===id);return a.prompt+'\\n'+a.sequence.map(([t,d])=>t+' 秒 '+d).join(' → ')+'\\n'+a.question+'\\n回答　'+a.answer}).join('\\n\\n')
}
$('trial').onchange=$('eye').onchange=draw;draw()
</script></html>"""
lines=[]
for l,d in checks.items():
 c=d['counts']
 if c['runs']!=8*int(l):
  lines.append(f"<p>L{l} · 视觉扫描进行中，已完成 {c['runs']} / {8*int(l)} 条路线。</p>")
  continue
 lines.append(f"<p><b>L{l} · 种子 {d['pair']} · {d['eligibility']}</b>　Oracle 8/8，执行 {c['success']+c['collision']+c['timeout']} 个取盘分支和 {c['idleTimeout']} 条纯等待超时。共 {c['frames']} 组同步画面，{len(d['violations'])} 组未达到视觉筛查门槛。</p>")
extra=load('oven-2/diagnostic-1-3.json')
lines.append(f"<p>另测要求选择不同烤盘的 L2 种子 1 和 3，结果为 {extra['eligibility']}，早期差异 {extra['historyDifference']} 像素。此对仅作诊断，未替换原配对，也未调用模型。</p>")
for key,v in [('COST',str(cost)),('CHECKS',''.join(lines)),('SCORES',json.dumps(scores)),('CALLS',json.dumps(calls,ensure_ascii=False)),('PICS',json.dumps(pics))]:page=page.replace(key,v)
Path('01-review.html').write_text(page)
