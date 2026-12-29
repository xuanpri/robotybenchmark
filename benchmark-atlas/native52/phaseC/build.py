"""Build a standalone visual calibration and planning library. No experiment labels or test frames."""
import ast,json,os,sys,time
from pathlib import Path
import cv2,numpy as np
root=Path(__file__).resolve().parent
os.chdir(root)
sys.path.insert(0,str(root.parent))
from prompts import prompt
cv2.setNumThreads(1)
def rules():
    # Parameterized rules only. Never bundle seeds, generators, stored trajectories or job labels.
    keep={'clip','plans','sample','run','exit_side','flight','radii','_flight'}
    text='import math,itertools\nfrom math import sqrt\nfrom functools import lru_cache\n'
    for file in ['collision.py','engine.py']:
        for nd in ast.parse(Path('..',file).read_text()).body:
            if (isinstance(nd,ast.FunctionDef) and nd.name in keep) or (isinstance(nd,ast.Assign) and nd.targets[0].id in {'MULTI','CROSS','TWO','LIMIT','PAIR','OBS'}):
                if getattr(nd,'name','')=='run':
                    nd.body=[a for a in nd.body if 'DESIGN' not in ast.unparse(a)]
                text+=ast.unparse(nd)+'\n'
    Path('physics.py').write_text(text)
    catalog={}
    for s in range(1,53):
        for n in (2,3):
            key='\n'.join(prompt(s,n))
            row=catalog.setdefault(key,[s,[]]);assert row[0]==s
            row[1].append(n)
    Path('public.json').write_text(json.dumps(catalog,ensure_ascii=False))
def bank(folder,destdir='banks'):
    slots=json.loads((folder/'index.json').read_text())
    store={'slots':np.array(slots,dtype=str)}
    for k,(i,kind,l,r,num,h) in enumerate(slots):
        images=np.stack([cv2.imread(str(folder/f'{k}-{j}.png')).reshape(-1,3) for j in range(num+1)])
        span=np.ptp(images,axis=0).max(1)
        ids=np.flatnonzero(span>=14)
        # The lower lift rulers are independent. Exclude coupled deck translation.
        if folder.name in ("202","203") and kind=="u":ids=ids[(ids//512>=106)&(ids//512<126)]
        if not len(ids):raise ValueError((folder,k,'no signal'))
        if len(ids)>16000:ids=ids[np.linspace(0,len(ids)-1,16000).astype(int)]
        store[f'idx{k}']=ids.astype(np.int32)
        store[f'pic{k}']=images[:,ids]
        if k==0:store['ref']=images[0]
        del images
    dest=Path(destdir,folder.name+'.npz')
    np.savez_compressed(dest.with_suffix('.part.npz'),**store)
    dest.with_suffix('.part.npz').replace(dest)
    print(folder.name,flush=True)
if __name__=='__main__':
    rules();Path('banks').mkdir(exist_ok=True)
    while True:
        pending=[p.parent for p in Path('charts').glob('*/index.json') if not Path('banks',p.parent.name+'.npz').exists()]
        for folder in sorted(pending):bank(folder)
        if len(list(Path('banks').glob('???.npz')))==104 or '--once' in sys.argv:break
        if not pending:time.sleep(3)
