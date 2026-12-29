from common import *
import collections
for base in [V.parent/'sites/holdout',V/'test']:
 t=rows(base/'summary.csv')
 print(base.name,{k:sum(int(r[k]) for r in t) for k in list(t[0])[3:-1]})
 print(max(int(r['shift']) for r in t),t[17]['shift'])
q=rows(V/'test/pair-audit.csv')
print([r['id'] for r in q if not int(r['passes_all'])])
stages=rows(V/'test/stages.csv')
print(sum(int(r['actions']) for r in stages))
for k in list(stages[0])[2:-1]:print(k,[r['id'] for r in stages if int(r[k])])
