"""Post-score only. Compare estimated instrument readings to simulator parameters."""
import csv,json,os
from pathlib import Path
import numpy as np
os.chdir(Path(__file__).resolve().parent)
read=lambda p:json.loads(Path(p).read_bytes())
notes=read('../revision24/notes.json')
rows=[]
for sid in notes:
    results=read('predictions/'+sid+'.json')['results']
    worlds=read('../worlds/'+sid+'.json')
    for key,r in results.items():
        _,g,i=key.split('-')
        w=worlds[g][int(i)]
        assert len(r['fit'])==len(w['a'])
        for k,(fit,a) in enumerate(zip(r['fit'],w['a'])):
            if sid=='25' and k!=2:continue
            y,x=a[2],fit[2]
            if sid=='25':x,y=int(x>.5),int(y>.5)
            rows.append(dict(id=key,slot=k+1,truth=y,estimate=x,absolute_error=abs(x-y)))
    errors=[v['absolute_error'] for v in rows if v['id'].startswith(sid+'-')]
    print(sid,len(errors),*(round(float(v),5) for v in (np.median(errors),np.max(errors))))
with open('cues.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
