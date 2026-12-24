from pathlib import Path
import numpy as np,json
from PIL import Image
out={}
for l,s in [(1,1),(2,2)]:
 for v in ['full','limited']:
  a,b=[Path(f'{l}-{x}-{v}') for x in (0,s)]
  data={}
  for t in [0,1,2,3,5,6]:
   p=[d/f'{t}.png' for d in (a,b)]
   if not all(f.exists() for f in p):continue
   x,y=[np.asarray(Image.open(f).convert('RGB'),dtype=int) for f in p]
   diff=np.abs(x-y).max(axis=-1)
   data[t]=dict(changed=int((diff>10).sum()),maximum=int(diff.max()),exact=bool(not diff.any()))
  out[f'L{l}-{v}']=data
print(out)
Path('difference.json').write_text(json.dumps(out,indent=2))
