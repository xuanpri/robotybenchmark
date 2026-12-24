"""Locate near-uniform review frames for examination beside their earlier versions."""
from pathlib import Path
import json
import sys
from PIL import Image

root=Path(__file__).resolve().parent
for site in sys.argv[1:]:
    for grade in ['L1','L2']:
        run=site+'-'+grade
        old=root/site/'before'
        ticks=json.loads((old/(run+'.json')).read_text())['ticks']
        paths=[old/(run+'.jpg'), root/site/(grade+'-timeline.jpg')]
        summary={}
        for name,path in zip(['before','after'],paths):
            if not path.exists():
                continue
            with Image.open(path) as sheet:
                rows=[]
                for tick in range(ticks+1):
                    x=tick%4*300+150
                    y=tick//4*112
                    eye=sheet.crop((x,y,x+150,y+94)).convert('RGB')
                    counts=eye.point(lambda c:c//32*32).getcolors(512)
                    fraction=max(n for n,_ in counts)/(150*94)
                    rows.append(round(fraction,3))
                summary[name]={'dominant':max(rows),'peak_s':rows.index(max(rows))/4,
                               'over_85pct_s':[i/4 for i,v in enumerate(rows) if v>=.85]}
        if len(summary)==2:
            (root/site/(run+'-framing.json')).write_text(json.dumps(summary,indent=2))
        print(run,summary)
