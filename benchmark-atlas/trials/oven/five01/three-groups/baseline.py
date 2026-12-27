"""Diagnostic, not an input to the model. Pick the smallest final B/R in fixed interior patches."""
import numpy as np,json
from pathlib import Path
from PIL import Image
jobs=json.loads(Path('design.json').read_text())
centers=[(145,171),(208,168),(271,167),(333,166),(395,164)]
results=[]
for j in jobs:
 f=Path('frames')/f"{j['chain']}-{j['round']}"/'3.png'
 img=np.asarray(Image.open(f).convert('RGB'),float)
 scores=[]
 for x,y in centers:
  patch=img[y-4:y+4,x-12:x+12]
  scores.append(float(np.median(patch[:,:,2]/np.maximum(patch[:,:,0],1))))
 results.append(dict(round=j['round'],chain=j['chain'],guess=1+int(np.argmin(scores)),truth=j['answer'],scores=scores))
print(sum(x['guess']==x['truth'] for x in results))
Path('single-frame.json').write_text(json.dumps(results,indent=1))
