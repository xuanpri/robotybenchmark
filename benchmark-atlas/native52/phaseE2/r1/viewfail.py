from common import *
import numpy as np
for f in sorted((V/'gates').glob('*.json')):
 s=f.stem;d=read(f)['fail']
 if not d:continue
 print(s,{k:len(v) for k,v in d.items()})
 if sys.argv[1:] and s not in sys.argv:continue
 for k in ('C','E1'):
  for pool,u in d.get(k,[])[:2]:
   q=read(V/('full' if k=='C' else 'limited')/f.name)[pool][u];w=read(V/pool/s/'worlds.json')[u.split('-')[1]][int(u[-1])]
   print(u,q['mode'],q['start'],q['pick'],w['valid'][:2],np.round(q['fit'],4).tolist(),np.round(w['a'],4).tolist())
