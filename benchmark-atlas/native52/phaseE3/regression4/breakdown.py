from r3 import *
import ast
w=rows(V/'holdout/summary.csv');pairs=rows(V/'holdout/pairs.csv')
for title,sel in [('all',w),('modified',[r for r in w if int(r['modified'])]),('other',[r for r in w if not int(r['modified'])])]:
 print(title,len(sel),{k:sum(int(r[k]) for r in sel) for k in w[0] if k not in ['id','name','modified','shift']})
print('fully strict',[r['id'] for r in w if int(r['strict'])==18])
print('top failure',[(r['id'],r['name'],r['strict'],r['full'],r['limited']) for r in sorted(w,key=lambda r:int(r['strict']))[:10]])
for k in ['unsolved','overlap','visibility_fail','first_diff','late_diff']:
 print(k,[(r['id'],r[k]) for r in w if int(r[k])])
print('shift>=15',[(r['id'],r['shift']) for r in w if int(r['shift'])>=15 or r['id']=='18'])
print('site18',next(r for r in w if r['id']=='18'))
for e in ['full','limited']:
 for p in '01':
  q=[r for r in pairs if ast.literal_eval(r['P'+p])]
  print(e,p,len(q),sum(int(r[e+p+'_ok']) for r in q))
print('strongest shortcuts')
groups=rows(V/'holdout/groups.csv')
for k in ['plan_max','time_max']:
 print(k,Counter(x[k] for x in groups),[r['id']+'-'+r['group'] for r in groups if int(r[k])==9])
