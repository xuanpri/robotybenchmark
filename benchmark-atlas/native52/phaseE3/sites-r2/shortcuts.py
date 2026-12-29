"""Audit all projected success sets against the original E3 release."""
from common import *
from collections import Counter
from affected import affected
def run():
 old=V.parent/'sites-pre-fix'
 records=[]
 for sid in ['01']+sites:
  def load_release(root):
   return read(V.parent/'oven/base/01/worlds.json' if sid=='01' else root/'results'/sid/'base.json')
  prior,current=map(load_release,(old,V))
  for g,worlds in current.items():
   assert len(worlds)==9
   row=dict(id=sid,group=g)
   for key,ws in [('old',prior[g]),('new',worlds)]:
    for kind,j in [('plan',1),('time',0)]:
     hits=Counter()
     for w in ws:
      assert w['valid']
      hits.update({z[j] for z in w['valid']})
     row[key+'_'+kind]=sorted(k for k,v in hits.items() if v==9)
     row[key+'_'+kind+'_max']=max(hits.values())
     if key=='new':assert max(hits.values())<9,(sid,g,kind)
   if sid not in affected:assert [w['valid'] for w in worlds]==[w['valid'] for w in prior[g]]
   records.append(row)
 assert len(records)==208
 for metric in ['plan','time']:
  for version in ['old','new']:
   print(metric,version,Counter(r[version+'_'+metric+'_max'] for r in records))
 save(V/'shortcuts.csv',records)
 for path in [old,V]:
  pairs=rows(path/'pairs.csv')
  print(path.name,'first differences',sum(int(r['first']) for r in pairs))
  if path==V:assert len(pairs)==936 and not any(int(r['first']) for r in pairs)
 print('fixed offset max',Counter(r['fixed_shift'] for r in rows(V/'scenes.csv')))
if __name__=='__main__':run()
