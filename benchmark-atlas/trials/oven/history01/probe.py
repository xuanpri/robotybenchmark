from solver import *
from pathlib import Path
for p in sorted(Path('calibration').glob('*')):
 if not (p/'3.png').exists():continue
 policy=Policy(base64.b64encode(Path('../gold3/gold.png').read_bytes()))
 for t in range(4):
  policy.act(base64.b64encode((p/f'{t}.png').read_bytes()),t,['wait'],None,3)
 f=np.array([v for t,v in policy.values])
 speed=-np.diff(f,axis=0)
 print(p.name,'start',f[0].round(3),'end',f[-1].round(3),'peak',speed.max(0).round(3),'avg',speed.mean(0).round(3),'t',((f[-1]-policy.gold)/(.4*speed.max(0))).round(2))
