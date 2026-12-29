from holdout import *
pool=set()
for sid in ['01']+sites:
 data=read(H/'base'/sid/'worlds.json')
 sample=read(H/'base'/sid/'sampling.json')
 assert len(set(sample['selected']))==9 and not pool.intersection(sample['selected'])
 pool.update(sample['selected'])
 dev=src('base',sid) if sid!='01' else read(V.parent/'oven/base/01/worlds.json')
 prev=read(V.parent/'sites/holdout/base'/sid/'worlds.json')
 for g,group in data.items():
  assert [w['seed'] for w in group]==sample['selected']
  for prior_data in [dev,prev]:
   assert not set(sample['selected']).intersection(w.get('seed') for w in prior_data[g])
   assert not any(w['a']==t['a'] for w in group for t in prior_data[g])
assert len(pool)==468
print('468 distinct seeds, no matching seed or same-group parameter vector in R3 development or R3 holdout, four variants aligned.')
