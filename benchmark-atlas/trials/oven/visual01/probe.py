import numpy as np
from PIL import Image
def feat(im,x,y,w,h):
 a=im[y-h:y+h,x-w:x+w].astype(float)
 r,g,b=np.moveaxis(a[:,:,:3],2,0)
 return np.median(b/r)
for v in ['limited','full']:
 for s in range(4):
  ims=[np.array(Image.open(f'calibration/{s}-{v}/{t}.png')) for t in range(4)]
  for off in [0,-3,3]:
   rois=[(196,170+off,28,5),(311,165+off,24,5)] if v=='limited' else [(211,165+off,10,2),(256,156+off,10,2)]
   f=np.array([[feat(a,*roi) for roi in rois] for a in ims])
   print(v[0],s,off,f[0].round(4),f[-1].round(4),(f[0]-f[-1]).round(4),((f[0]-.58)*3/(f[0]-f[-1])).round(1))
