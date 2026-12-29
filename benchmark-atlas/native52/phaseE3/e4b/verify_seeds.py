from scope import sites6
from holdout import *
pool=set()
for sid in sites6:
 data=read(H/'base'/sid/'worlds.json')
 sample=read(H/'base'/sid/'sampling.json')
 assert len(set(sample['selected']))==9 and not pool.intersection(sample['selected'])
 pool.update(sample['selected'])
 dev=src('base',sid) if sid!='01' else read(V.parent/'oven/base/01/worlds.json')
 prev=read(V.parent/'sites/holdout/base'/sid/'worlds.json')
 for g,group in data.items():
  assert [w['seed'] for w in group]==sample['selected']
  earlier=[dev,prev,read(V.parent/'r5/test/base'/sid/'worlds.json'),read(V.parent/'r4/test/base'/sid/'worlds.json')]
  for base in [V/'pilot',V.parent/'e4/test',V.parent/'r6/test',V.parent/'r4/pilot',V.parent/'r4/trial',V.parent/'r4/trial2']:
   path=base/'base'/sid/'worlds.json'
   if path.exists():earlier.append(read(path))
  for pilot in (V.parent/'r5').glob('pilot*/base/'+sid+'/worlds.json'):
   if pilot.parent.parent.parent!=H:earlier.append(read(pilot))
  for prior_data in earlier:
   assert not set(sample['selected']).intersection(w.get('seed') for w in prior_data[g])
   assert not any(w['a']==t['a'] for w in group for t in prior_data[g])
assert len(pool)==468
print('468 distinct seeds, no matching seed or same-group parameter vector in R3 development , R3, R4, R5, R6 and E4 holdouts, four variants aligned.')
