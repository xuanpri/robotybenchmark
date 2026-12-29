"""Index the latest per-site checks. Each row keeps its own source and seed."""
from holdout import *
from design import predict
import publish6
assert H.name=='current'
(H/'base').mkdir(exist_ok=True,parents=True)
sources=[]
for n in range(1,53):
 sid=f'{n:02}'
 folder='gate-final' if sid=='07' else 'smoke' if sid=='42' else 'confirm' if sid in ('17','29','43','50','52') else 'test'
 path=V/folder
 d=H/'base'/sid
 if not d.exists():d.symlink_to('../../'+folder+'/base/'+sid)
 assert d.resolve()==(path/'base'/sid).resolve()
 seed=read(d/'sampling.json')['seed']
 sources.append(dict(id=sid,source=folder,master=seed,checks='../'+folder+'/base/'+sid+'/checks.json'))
 for eye in ['full','limited']:
  f=H/(sid+'-'+eye+'.json')
  if not f.exists():f.symlink_to('../'+folder+'/'+f.name)
  assert f.resolve()==(path/f.name).resolve()
  for uid,q in read(f).items():
   if 'answer' not in q:assert 'error' in q;continue
   stock=[q['start'],q['pick']]
   expected=stock if n==1 else predict(n,q['fit'],q['event'],params[sid],stock)
   assert list(expected)==q['answer']
save(H/'sources.csv',sources)
publish6.publish()
f=H/'summary.html'
s=f.read_text().replace('E4b 独立留出验证','E4 分场最新记录').replace('独立留出验证 · E4b','E4 · 分场最新记录')
s=s.replace('52 场 · 468 个选入种子 · 936 对 · 1,872 题','分场最新验收 · 52 场 · 936 对 · 1,872 题')
s=s.replace('渲染前按可行性和组内覆盖率选题，盲测后未补抽。','本页汇集不同修订批次，不能作为同一轮全库盲测成绩。')
s=s.replace('</header>','<a href="../test/summary.html">完整 E4b 原始记录</a><a href="../confirm/summary.html">六场复验</a><a href="sources.csv">批次索引</a></header>')
s=s.replace("const grid=el('grid')","el('state').textContent='批次 '+("+json.dumps({z['id']:z['source']+' · '+str(z['master']) for z in sources})+")[id]+'　'+el('state').textContent;const grid=el('grid')")
s=s.replace("const first=db[","if(!keys.some(failed)){el('fail').disabled=true;el('fail').textContent='无反例'}\nconst first=db[")
f.write_text(s)
