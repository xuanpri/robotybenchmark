import cv2,numpy as np,sys
def get(s,i):
 p=f'phaseD/{sys.argv[1]}/{s}/N3D1P0/0/{i}.png'
 x=cv2.imread(p);return cv2.resize(x,(224,140)) if x is not None else np.zeros((140,224,3),np.uint8)
a=[np.hstack([get(s,i) for i in [0,4]]) for s in sys.argv[2:]]
cv2.imwrite('/tmp/look.jpg',np.vstack([np.hstack(a[j:j+2]) for j in range(0,len(a),2)]))
