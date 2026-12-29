from holdout import *
import scope
assert H.name=='confirm'
scope.sites6=ids=['07','17','29','43','50','52']
from design import predict
import generalize,publish6
pool=set()
for sid in ids:
 worlds=read(H/'base'/sid/'worlds.json')
 seeds=set(w['seed'] for w in worlds['N2D1P0'])
 assert len(seeds)==9 and not seeds&pool
 pool.update(seeds)
 for g,ws in worlds.items():
  for l in [src('base',sid)[g]]:
   assert not any(w['a']==z['a'] for w in ws for z in l)
 for eye in ('full','limited'):
  db=read(H/f'{sid}-{eye}.json')
  assert len(db)==36
  for uid,q in db.items():
   if 'answer' not in q:
    assert 'error' in q
    print(uid,eye,q['error']);continue
   assert q['answer']==list(predict(int(sid),q['fit'],q['event'],params[sid],[q['start'],q['pick']]))
# Keep all scoring rules. Replace full-suite cardinalities only.
source=(V/'generalize.py').read_text().replace('len(summary)==52 and len(pairs)==936 and len(bygroup)==208','len(summary)==len(sites6) and len(pairs)==18*len(sites6) and len(bygroup)==4*len(sites6)')
exec(compile(source,'generalize.py','exec'),vars(generalize))
source=(V/'publish6.py').read_text().replace('len(details)==936','len(details)==len(sites6)*18')
exec(compile(source,'publish6.py','exec'),vars(publish6))
publish6.publish()
f=H/'summary.html';s=f.read_text().replace('52 场 · 468 个选入种子 · 936 对 · 1,872 题','6 场 · 54 个选入种子 · 108 对 · 216 题').replace('E4b 独立留出验证','E4b 六场复验').replace('独立留出验证 · E4b','E4b · 六场独立复验')
s=s.replace('const first=db[',"if(!keys.some(failed)){el('fail').disabled=true;el('fail').textContent='无反例'}\nconst first=db[")
s=s.replace('</header>','<a href="../test/summary.html">全库留出记录</a></header>')
f.write_text(s)
