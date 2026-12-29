import json
from pathlib import Path
jobs={}
for f in Path('worlds').glob('*.json'):
 a=json.load(open(f));b=json.load(open('evidence/draw-v1/'+f.name));r=[i for i,(x,y) in enumerate(zip(a['N3D1P0'],b['N3D1P0'])) if x['a']!=y['a']]
 if r:jobs[str(int(f.stem))]=r
for s in [15,20,29,43]:jobs[str(s)]=list(range(9))
print(jobs)
Path('rerun.json').write_text(json.dumps(jobs))
