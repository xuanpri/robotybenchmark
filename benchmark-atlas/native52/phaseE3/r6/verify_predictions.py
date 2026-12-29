from scope import sites6
from holdout import *
from design import predict
from collections import Counter
errors=Counter()
for sid in sites6:
 for e in ['full','limited']:
  for uid,q in read(H/f'{sid}-{e}.json').items():
   if 'answer' not in q:
    assert 'error' in q
    print('Unscorable prediction retained as failure',uid,e,q['error']);continue
   stock=[q['start'],q['pick']]
   answer=stock if sid=='01' else predict(int(sid),q['fit'],q['event'],params[sid],stock)
   if list(answer)!=q['answer']:errors[sid,e]+=1
print('frozen scorer mismatches',errors)
assert not errors
