"""Independent calibration of podium height and tilt on a rectangular grid."""
import numpy as np,json,os,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
root=Path('fine')
x,y=np.meshgrid(np.arange(512),np.arange(320))
idx=np.flatnonzero((y>=112)&(y<231)&((abs(x-195)<16)|(abs(x-325)<16)|(abs(x-262)<16)))
if len(sys.argv)==1:
 for k,h in enumerate(np.linspace(.1,.9,17)):
  (root/f't{k}.json').write_text(json.dumps(dict(n=3,start=-.28,end=.74,count=340,idx=idx.tolist(),s=16,h=h)))
else:
 z={k:v for k,v in np.load('aux/163.npz').items() if not k.startswith('tide')}
 z['tideIndex']=idx
 for k in range(17):z[f'tide{k}']=np.memmap(root/f't{k}-0.bin',dtype=np.uint8,mode='r',shape=(341,len(idx),3))
 np.savez_compressed('aux/163.npz',**z)
