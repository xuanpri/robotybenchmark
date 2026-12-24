from PIL import Image
import numpy as np
def feat(x):
 r,g,b=np.moveaxis(x.astype(float),2,0)
 return np.round([np.median(b/r),np.median(g/r),np.median(b/g),np.median(r),np.median(g),np.median(b)],4)
x=np.array(Image.open('../gold3/gold.png'))[:,:,:3]
print('ref',feat(x[57:87,64:186]))
for v in ['full','limited']:
 for i in ['2-0','2-2','1-1']:
  for t in [0,1,2,3]+([6,8] if v=='full' else []):
   x=np.array(Image.open(f'../gold3/{i}-{v}/{t}.png'))[:,:,:3]
   a,b=(x[163:168,201:221],x[154:159,246:266]) if v=='full' else (x[164:175,166:226],x[159:169,286:336])
   print(v[0],i,t,feat(a),feat(b)[:3])
