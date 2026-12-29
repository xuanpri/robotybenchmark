"""Replay prior ambiguous worlds with the image policy and separately check their solution sets."""
import os,json,hashlib
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
os.environ['OPENBLAS_NUM_THREADS']='1'
import cv2,numpy as np
from vision import predict,catalog
read=lambda p:json.loads(Path(p).read_bytes())
old=read('../revision25/old.json')
new=read('../revision25/new.json')
assert len(old)==1 and old.keys()==new.keys()
out={}
for sid,v in sorted(new.items()):
    assert old[sid]['identical'] and not v['identical']
    frames=[];row={}
    for side in ['left','right']:
        w=v[side];base=old[sid][side]
        assert dict(w,sha=base['sha'])==base
        ims=np.stack([cv2.imread(f'../revision25/new/{sid}/{side}{j}.png') for j in range(5)])
        frames.append(ims)
        prompt=next(k for k,(s,ns) in catalog.items() if s==int(sid) and w['n'] in ns)
        p=predict(prompt,ims.reshape(5,-1,3))
        a=[p['start'],p['pick']]
        row[side]=dict(predicted=a,exact=a in w['valid'] and a[0]==min(w['valid'])[0],valid=a in w['valid'],fit=p['fit'])
    row['delta']=(np.abs(frames[0].astype(int)-frames[1]).max(3)>10).sum((1,2)).tolist()
    assert min(row['delta'])>0
    out[sid]=row
    print(sid,row['delta'],[(row[k]['predicted'],v[k]['valid'][0],row[k]['exact']) for k in ['left','right']])
Path('../revision25/regression.json').write_text(json.dumps(out,indent=2,default=float))
