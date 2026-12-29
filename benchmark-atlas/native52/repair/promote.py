from pathlib import Path
import sys,os,shutil
os.chdir(Path(__file__).resolve().parents[1])
sys.path.insert(0,str(Path('phaseA').resolve()))
from score import *
P=Path('phaseA')
prev=Path('repair/backup')
def read(p):return json.loads(p.read_bytes())
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=1))
def table(p,r):
 with p.open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(r[0]));w.writeheader();w.writerows(r)
changes=read(Path('repair/notes.json'))
old=read(prev/P/'measurements.json');ver=read(prev/P/'release.json')
scene=list(csv.DictReader(open(prev/P/'scenes.csv',encoding='utf-8-sig')))
assert len(scene)==52 and len(changes)==31
trials=[];evidence={};files=[]
for r in scene:
 sid=r['scene'];s=int(sid)
 a=old[sid]['after'];b=a
 if sid in changes:
  b=load('repair',s)
  assert b and valid('repair',s) and summaries(b)['clear']==36,(sid,summaries(b))
  ver[sid]='repair'
  files.append((P/'repair'/(sid+'.probe'),Path('evidence',sid+'.json')))
  for rec in b:
   for j,sha in enumerate(rec['sha']):
    target=Path('frames',*rec['id'].split('-'),str(j)+'.png')
    src=P/'repair'/target
    assert hashlib.sha256(src.read_bytes()).hexdigest()==sha
    files.append((src,target))
 assert [x['id'] for x in a]==[x['id'] for x in b]
 r.update(stage=ver[sid],camera_revised=int(s==52),local_variant=ver[sid],revision=changes.get(sid,'保留 v2.2'),old_small=0,**{'before_'+k:v for k,v in summaries(a).items()},**summaries(b))
 evidence[sid]=dict(before=a,after=b)
 for x,y in zip(a,b):
  trials.append(dict(id=x['id'],stage=ver[sid],old_small=0,before='、'.join(x['marks']),after='、'.join(y['marks']),minimum=min(min(v['area']) for v in y['objects']),ratio=min(min(v['ratio']) for v in y['objects'])))
assert len(files)==31*181
for src,target in files:
 tmp=target.with_suffix('.new');shutil.copyfile(src,tmp);tmp.replace(target)
table(P/'scenes.csv',scene);table(P/'trials.csv',trials)
dump(P/'release.json',ver);dump(P/'measurements.json',evidence)
print(len(trials),min(t['minimum'] for t in trials),min(t['ratio'] for t in trials))
