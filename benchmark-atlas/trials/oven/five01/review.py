import json
from pathlib import Path
from PIL import Image
import numpy as np
jobs=json.loads(Path('design.json').read_text())
d=Path('frames')/f"{jobs[0]['chain']}-1"
def im(f):return np.asarray(Image.open(f).convert('RGB'),dtype=int)
counts={t:[int((abs(im(d/f'{t}.png')-im(d/f'mask-{t}-{k}.png')).max(axis=2)>10).sum()) for k in range(5)] for t in ['0','1','2','3','gold','late']}
print(counts)
assert all(min(v)>12 for v in counts.values())
for j in jobs:
 assert len(j['trays'])==5
 for t in ['0','1','2','3','gold','late']:
  with Image.open(f"frames/{j['chain']}-{j['round']}/{t}.png") as img:
   assert img.size==(512,320)
   img.verify()
Path('checks.json').write_text(json.dumps(counts))
Path('review.html').write_text('''<!doctype html><meta charset=utf-8><title>01 · 五盘烤箱</title><style>body{font:16px system-ui;background:#f7f5ed;color:#153b38;margin:20px auto;width:96%;max-width:1120px}button,select{font:inherit;padding:7px;border:1px solid #bbc6be;border-radius:6px;background:white;cursor:pointer;margin:3px}button.active{background:#15514f;color:white}img{display:block;width:100%;margin:10px auto;border-radius:10px}p{margin:8px}</style><h2>01　五盘烤箱　/　全景观察</h2><select id="job"></select><span id="bar"></span><img id="frame"><p id="status"></p><script>
const data='''+json.dumps(jobs)+''',job=document.getElementById('job'),bar=document.getElementById('bar')
data.forEach((j,k)=>job.add(new Option('第 '+j.round+' 轮 · 序列 '+j.chain,k)))
function show(i){const j=data[+job.value];document.getElementById('frame').src=(job.value==='0'?'hd':'frames/'+j.chain+'-'+j.round)+'/'+[0,1,2,3,'gold','late'][i]+'.png'
document.getElementById('status').textContent=(job.value==='0'?'高清预览':'原始观测')+'　·　'+(i<4?i+' 秒':(j.gold+(i-4)*4).toFixed(2)+' 秒　最先金黄的是 '+j.answer+' 号')
Array.from(bar.children).forEach((b,n)=>b.classList.toggle('active',n===i))}
;['0 秒','1 秒','2 秒','3 秒','首盘金黄','再过 4 秒'].forEach((t,i)=>{let b=document.createElement('button');b.textContent=t;b.onclick=()=>show(i);bar.appendChild(b)})
job.onchange=()=>show(0);show(0)</script>''')
