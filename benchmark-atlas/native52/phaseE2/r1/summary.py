from common import *
import numpy as np,ast
e=rows(V/'scenes.csv')
assert len(e)==52
measure=rows(V/'pairs.csv')
assert len(measure)==936
checks=[r for s in sites for r in rows(V/'checks'/(s+'.csv'))]
assert len(checks)==2240 and all(x['detected']==x['p'] for x in checks)
for name in ('full','limited'):
 assert all(all(q['hit'] for q in r.values()) for s in sites for k,r in read(V/name/(s+'.json')).items() if k in ['base','cross'])
for subset in [sites,locked,sites+list(locked)]:
 a=[r for r in measure if r['id'][:2] in subset]
 print(len(subset),len(a),'changed',sum(int(r['changed']) for r in a),'disjoint',sum(int(r['disjoint']) for r in a),'initial',sum(any(ast.literal_eval(r[k])[0]>=16 for k in ('full','limited')) for r in a))
print('counterexamples',sum(len(read(V/'gates'/(s+'.json'))['pairs'])//2-4 for s in sites))
print('early signals',min(max(col) for r in rows(V/'regions.csv') for col in zip(*ast.literal_eval(r['objects']))))
print('min target',min(q['minimum'] for s in sites for q in read(V/'gates'/(s+'.json'))['records']))
print('P1',sum(int(r['p']) for r in checks))
