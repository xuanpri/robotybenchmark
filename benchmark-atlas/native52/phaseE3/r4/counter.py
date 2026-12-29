from common import *
from collections import Counter
import hashlib
old=V.parent/'sites/holdout'
def freeze():
 dest=V/'counterexamples';dest.mkdir(exist_ok=True)
 records=[];issues=Counter()
 for x in rows(old/'pairs.csv'):
  if x['strict']=='1':continue
  tags=[]
  if x['status']!='eligible':tags.append(x['status'])
  for p in '01':
   if x['vis'+p]=='0':tags.append('visibility')
   if x['P'+p]=='[]':continue
   for e in ('full','limited'):
    if x[e+p+'_ok']=='0':tags.append(e+('_mode' if x[e+p+'_mode']!=p else '_fit'))
  tags=sorted(set(tags));issues.update(tags)
  records.append(dict(type='pair',id=x['id'],issue=tags,source='pairs.csv',seed=x['seed']))
 for x in rows(old/'groups.csv'):
  tags=[k for k in ('plan_max','time_max') if int(x[k])>=8]
  if tags:records.append(dict(type='group',id=x['id']+'-'+x['group'],issue=tags,source='groups.csv',seed=''));issues.update(tags)
 for x in rows(old/'summary.csv'):
  if int(x['shift'])>14:records.append(dict(type='site',id=x['id'],issue=['shift'],source='summary.csv',seed=''));issues['shift']+=1
 save(dest/'index.csv',records)
 with (dest/'original.sha256').open('w') as f:
  for path in sorted(old.rglob('*')):
   if path.is_file() and 'pilot' not in path.parts:print(hashlib.sha256(path.read_bytes()).hexdigest(),path.relative_to(old),sep='  ',file=f)
 print(len(records),issues)
if __name__=='__main__':freeze()
