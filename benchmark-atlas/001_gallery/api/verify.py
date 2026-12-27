from pathlib import Path
import json,hashlib,sys
from PIL import Image
import numpy as np
v=sys.argv[1]
dirs=sorted(Path('frames',v).glob('*'))
for root in dirs:
 images=[]
 for i in range(9):
  folder=root/str(i)
  job=json.loads((folder/'job.json').read_text())
  assert job['index']==i and job['gold']>5
  if root.name.endswith('0') and (root.with_name(root.name[:-1]+'1')/str(i)).exists():
   assert (folder/'job.json').read_bytes()==(root.with_name(root.name[:-1]+'1')/str(i)/'job.json').read_bytes()
  frames=[]
  for t in (0,1,2,3,5):
   im=Image.open(folder/f'{t}.png')
   assert im.size==(1024,640)
   frames.append(np.asarray(im).astype('int16'))
  images.append(frames[-1])
  for a,b in zip(frames,frames[1:]):
   assert (abs(a-b).max(axis=-1)>2).sum()>100
 if v=='limited':assert all(np.array_equal(im,images[0]) for im in images)
 print(root,'OK')
