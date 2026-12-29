import json,sys,re
from pathlib import Path
for v in ['full','limited']:
 paths=list(Path(v).glob('*/*.response.json'))
 data=[json.loads(p.read_text()) for p in paths]
 if not data: continue
 print(v,len(paths),'cost',round(sum(float(x['usage']['cost'].strip('¥')) for x in data),4),'completed groups',sum(len(list(d.glob('*.response.json')))==9 for d in Path(v).glob('*')),'bad',[(str(p),x['answer'][:70],x['status']) for p,x in zip(paths,data) if x['status']!='completed' or not re.fullmatch(r'(\d+)\s+(\d+(?:\.\d+)?)',x['answer'])][:5])
