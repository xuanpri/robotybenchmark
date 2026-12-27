import random,json
from pathlib import Path
rng=random.Random(24120901)
tasks=[]
for r in range(1,9):
    chains=list(range(1,7));rng.shuffle(chains)
    for p in range(3):
        while True:
            base=rng.uniform(.022,.096)
            rate=rng.uniform(.036,.066)
            swing=rate*rng.uniform(.60,.94)
            sign=rng.choice([-1,1])
            end=base+rate*3
            fast=3+(.49-end)/(.4*(rate+swing))
            slow=3+(.49-end)/(.4*rate)
            if slow-fast>3 and slow<31 and fast>=8:break
        steady=[base,base+rate,base+rate*2,end]
        burst=[base,base+rate+sign*swing,base+2*rate+sign*swing,end]
        for side in (0,1):
            tasks.append(dict(chain=chains.pop(),round=r,pair=p,marks=[burst,steady] if not side else [steady,burst],truth=['LEFT','RIGHT'][side],gold=fast,other=slow))
tasks.sort(key=lambda q:(q['round'],q['chain']))
f=Path('design.json')
if f.exists():assert json.loads(f.read_text())==tasks
else:f.write_text(json.dumps(tasks,indent=2))
