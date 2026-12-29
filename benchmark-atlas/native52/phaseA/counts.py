from score import *
for stage in sys.argv[1:]:
 for p in sorted(Path('phaseA',stage).glob('??.json')):
  i=int(p.stem);r=load(stage,i);q=summaries(r)
  a=[v for x in r for v in x['objects']]
  print(p.stem,'+' if valid(stage,i) else '!',q['clear'],q['minimum'],q['ratio'],' '.join(f"{k}:{sum(k in v['marks'] for v in a)}" for k in sorted(set(k for v in a for k in v['marks']))))
