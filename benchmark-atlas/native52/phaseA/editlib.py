import json
from pathlib import Path
p=Path('tune.js');s=p.read_text();cams=json.load(open('tune.json'))
def sub(x,y):
 global s
 assert s.count(x)==1,x
 s=s.replace(x,y)
def view(i,*a):cams[str(i)]=a
def save():
 p.write_text(s);Path('tune.json').write_text(json.dumps(cams,indent=1))
