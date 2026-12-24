"""Build the offline comparison from the archived audit and Gallery samples."""
import json,re,base64,io
from pathlib import Path
from PIL import Image
d=Path(__file__).resolve().parent
source=(d.parent/'01-style-layout.html').read_text()
before=source.split('const records=',1)[1].split('\nconst el=',1)[0]
data=json.loads(before)
changes=dict(line.split(' ',1) for line in (d/'changes.txt').read_text().splitlines())
assert len(changes)==42 and set(changes)==set(json.loads((d/'active.json').read_text()))
assert len(data)==52
for r in data:
 n=r['n']
 assert (n in changes)==(r['rank']!='保留')
 r['change']=changes.get(n,'原样保留，用作对照。')
 if n in changes:
  for g in ('L1','L2'):
   frames=json.loads((d/f'{n}-{g}.json').read_text())
   assert frames[-1]['clock'].endswith('success')
   assert [f['time'] for f in frames]==[f['time'] for f in r[g]]
   for f in frames:
    for k in ('full','limited'):
     img=Image.open(io.BytesIO(base64.b64decode(f[k].split(',')[1])))
     assert img.size==(512,320)
     img.thumbnail((512,320));buf=io.BytesIO();img.save(buf,format='WEBP',quality=82)
     f[k]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
   r['new'+g]=frames
page=source.replace(before,'DATA_HERE').replace('atlas-style-layout-review-1','atlas-layout-comparison-1').replace('atlas-style-layout-notes','atlas-layout-comparison-notes')
page=page[:page.index('<header>')]+'''<header><small>OUT-OF-VIEW BENCHMARK　／　第一步 · 风格与布局</small>
<h1>42 个场地改前与改后</h1><p>18 个优先改造　·　24 个局部完善　·　10 个保留作对照</p>
<p>左侧为原审阅图，右侧为新版。默认显示 L2，切换等级、视角或时刻可以同步比较。点击图片放大。保留场地只显示原图。</p>
<details><summary>抽查范围与待复核项</summary><p>84 关均以开发种子 0 的 Oracle 回放，截取开场、中段及终点，合计 252 个同步时刻。对照图经过压缩。重点复看 05 的盒口、06 的握柄、30 的横梁、32 的木马及 46 的分叉。此页仅用于风格与布局审阅。任务逻辑、逐帧遮挡和配对认证仍待单独检查。</p></details>
<p><a href="../collection/gallery.html">浏览图库</a>　<a href="../collection/gallery-review.html">时间线批注</a>　<a href="01-style-layout.html">原审阅记录</a>　<small>此页批注按场地保存，请导出 JSON 留存。</small></p></header>
''' +page[page.index('<nav>'):]
page=page.replace('<option value="">全部等级</option>','<option value="changed">已修改</option><option value="">全部场地</option>').replace("(!el('rank').value||r.rank===el('rank').value)","(!el('rank').value||r.rank===el('rank').value||(el('rank').value==='changed'&&r.rank!=='保留'))")
page=page.replace('<input id="query"', '<select id="grade"><option>L2</option><option>L1</option></select><input id="query"')
page=page.replace("'<p>'+r.obs", "'<p>'+r.obs").replace("<p>'+r.obs+'</p><p><b>建议　</b>'+r.advice+", "<p><b>原审阅　</b>'+r.obs+'</p><p><b>本次　</b>'+r.change+")
page=page.replace("for(const grade of ['L1','L2']){","const grade=el('grade').value\n for(const version of (r.rank==='保留'?['']:['','new'])){").replace('const t=r[grade]', 'const t=r[version+grade]').replace("<figcaption>'+id+", "<figcaption>'+(version?'改后　':r.rank==='保留'?'保留　':'改前　')+id+").replace("img.alt=id+", "img.alt=(version?'改后 ':'原图 ')+id+")
page=page.replace('01 · 风格与布局审阅','01 · 风格与布局改前改后').replace('DATA_HERE',json.dumps(data,ensure_ascii=False))
(d.parent/'01-layout-revised.html').write_text(page)
def thumbs(path):
 return dict(re.findall(r'class="card"[^>]*href="#(\d\d-L[12])"><img [^>]*src="data:image/webp;base64,([^"]+)',path.read_text()))
for f in ['gallery.html','gallery-review.html']:
 old=thumbs(d/'before'/f)
 new=thumbs(d.parents[1]/'collection'/f)
 assert len(old)==len(new)==104
 for id,img in new.items():
  if id[:2] in changes:
   assert base64.b64decode(img)==(d/(id+'.webp')).read_bytes() and img!=old[id],id
  else:assert img==old[id],id
 print(f,'84 updated, 20 identical covers')
