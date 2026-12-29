from PIL import Image
import numpy as np
from multiprocessing import Pool
from pathlib import Path
import json,sys
def check(p):
 frames=[np.asarray(Image.open(p/f'{k}.png'),dtype='int16')[:,:,:3] for k in range(4)]
 return '-'.join(p.parts[-3:]),[int((np.abs(a-b).max(axis=2)>10).sum()) for a,b in zip(frames,frames[1:])]
if __name__=='__main__':
 dest=Path('evidence/motion.json')
 r=json.loads(dest.read_text()) if sys.argv[1:] else {}
 with Pool(12) as pool:
  for k,v in pool.imap_unordered(check,[p for i in sys.argv[1:] or ['*'] for p in Path('frames').glob(i+'/*/*')],chunksize=8):r[k]=v
 dest.write_text(json.dumps(r))
 from collections import Counter
 print(Counter(k[:2] for k,v in r.items() if sum(x>=64 for x in v)<2))
