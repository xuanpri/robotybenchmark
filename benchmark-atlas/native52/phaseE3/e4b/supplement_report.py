"""Reuse the original seven stage publisher, substituting the prospective cohort size only."""
import scope,os
from holdout import *
assert H.name=='followup'
scope.sites6=ids=['07','17','29']
import generalize,publish6
from design import predict
for s in ids:
 for eye in ['full','limited']:
  for u,q in read(H/f'{s}-{eye}.json').items():
   assert q['answer']==list(predict(int(s),q['fit'],q['event'],params[s],[q['start'],q['pick']]))
source=(V/'generalize.py').read_text().replace('len(summary)==52 and len(pairs)==936 and len(bygroup)==208','len(summary)==len(sites6) and len(pairs)==18*len(sites6) and len(bygroup)==4*len(sites6)')
exec(compile(source,'generalize.py','exec'),vars(generalize))
source=(V/'publish6.py').read_text().replace('len(details)==936','len(details)==len(sites6)*18')
exec(compile(source,'publish6.py','exec'),vars(publish6))
publish6.publish()
f=H/'summary.html';s=f.read_text().replace('52 场 · 468 个选入种子 · 936 对 · 1,872 题','3 场 · 27 个选入种子 · 54 对 · 108 题').replace('E4b 独立留出验证','E4b 专项复验').replace('独立留出验证 · E4b','E4b · 07、17、29 专项复验')
s=s.replace('const first=db[',"if(!keys.some(failed)){el('fail').disabled=true;el('fail').textContent='无反例'}\nconst first=db[")
f.write_text(s)
