from common import *
from collections import Counter
r=[q for sid in ['01']+sites for q in read(V/'stress'/(sid+'.json'))]
assert len(r)==312
save(V/'structure.csv',r)
for stage in ['test','stress']:
 subset=[x for x in r if x['stage']==stage]
 print(stage,len(subset),'unfilled',sum(not x['filled'] for x in subset))
 for v in ['raw_','']:
  print(v or 'balanced',{k:sum(x.get(v+k,0) for x in subset) for k in ['eligible','overlap','empty','plan','time','high_shift']},'shift max',max(x.get(v+'shift',0) for x in subset))
print('18',[(x['raw_shift'],x['shift']) for x in r if x['id']=='18' and x['filled']])
