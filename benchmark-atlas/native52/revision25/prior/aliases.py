"""Independent stress tests. This script and its files never enter the policy."""
import random,itertools,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from engine import evaluate,draw,sample,OBS
result={}
for s in [2,4,5,9,11,13,14,18,19,20,21,23,24,25,28,31,38]:
    rng=random.Random(814900+s)
    found=None
    for trial in range(1000):
        src=draw(s,rng)
        for n in [3,2]:
            a=[list(o) for o in src[:n]]
            choices=[]
            for h in [[.11]*n,[.89]*n,[.11,.89,.11][:n],[.89,.11,.89][:n]]:
                b=[[x,y,h[k] if (s!=31 or k) else z] for k,(x,y,z) in enumerate(a)]
                v=evaluate(s,b,0)
                if not v:continue
                early={tuple(x) for x in v if x[0]==v[0][0]}
                for old,gold,earlier in choices:
                    if not early.isdisjoint(earlier):continue
                    disjoint=set(map(tuple,v)).isdisjoint(map(tuple,gold))
                    if found and not disjoint:continue
                    def record(data,valid):return dict(a=data,valid=valid,n=n,p=0,frames=[sample(s,data,0,t) for t in OBS])
                    found=dict(left=record(old,gold),right=record(b,v),disjoint=disjoint)
                choices.append((b,v,early))
            if found and found['disjoint']:break
        if found and (found['disjoint'] or trial>150):break
    if found:result[f'{s:02}']=found
    print(s,found and found['disjoint'],flush=True)
Path(__file__).with_name('pairs.json').write_text(json.dumps(result))
