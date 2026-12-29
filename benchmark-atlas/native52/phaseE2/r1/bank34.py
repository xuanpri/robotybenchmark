import cv2,numpy as np
for eye,key in [('limited','png'),('full','full')]:
 x=np.stack([cv2.imread(f'cal/{key}{j}.png').reshape(-1,3) for j in range(400)])
 idx=np.flatnonzero(np.ptp(x,axis=0).max(1)>50)
 print(eye,len(idx))
 np.savez_compressed(eye+'34.npz',idx=idx,x=x[:,idx])
