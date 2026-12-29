"""Independent upper bounds for fixed strategies and time translation."""
from r3 import *
import ast
def offset(base):
 allhits=Counter();early=Counter()
 for g,ws in base.items():
  if not g.endswith('0'):continue
  for w,alt in zip(ws,base[g[:-1]+'1']):
   t,k=w['valid'][0]
   for u,b in alt['valid']:
    if k==b:
     allhits[u-t]+=1
     if u==alt['valid'][0][0]:early[u-t]+=1
 return dict(sorted(allhits.items())),dict(sorted(early.items()))
def compare():
 rows3=[];shifts=[]
 for sid in ['01']+sites:
  def data(path):
   return read(path/'results'/sid/'base.json') if sid!='01' else read(V.parent/'oven/base/01/worlds.json')
  before=data(old);after=data(V)
  for g,l in after.items():
   assert len(l)==9 and all(w['valid'] for w in l)
   assert all(all(w[k]==z[k] for k in ['a','frames','p','index']) for w,z in zip(l,before[g]))
   if sid not in target:assert [w['valid'] for w in l]==[w['valid'] for w in before[g]]
   r=dict(id=sid,group=g)
   for title,j in [('plan',1),('time',0)]:
    for label,ws in [('old',before[g]),('new',l)]:
     count=Counter(x for w in ws for x in {v[j] for v in w['valid']})
     r[label+'_'+title]=dict(sorted(count.items()))
     r[label+'_'+title+'_max']=max(count.values())
    assert r['new_'+title+'_max']<=7,(sid,g,title)
   rows3.append(r)
  sh=dict(id=sid)
  for label,world in [('old',before),('new',after)]:
   v,t=offset(world)
   sh[label+'_hist']=v;sh[label+'_max']=max(v.values(),default=0);sh[label+'_earliest']=max(t.values(),default=0)
  assert sh['new_max']<=14,sh
  if sid=='18':assert sh['new_max']<=11
  shifts.append(sh)
 assert len(rows3)==208
 for k in ['plan','time']:
  for a in ['old','new']:print(k,a,Counter(r[a+'_'+k+'_max'] for r in rows3))
 print('old affected groups',sum(max(r['old_plan_max'],r['old_time_max'])==8 for r in rows3))
 print('max fixed shift',max(r['new_max'] for r in shifts),shifts[17])
 save(V/'shortcuts.csv',rows3);save(V/'offsets.csv',shifts)
if __name__=='__main__':compare()
