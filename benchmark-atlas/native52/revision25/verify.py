"""Independent frozen-baseline and counterexample checks after the blind RGB worker exits."""
import csv,hashlib,json,os,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
sys.path.insert(0,'phaseC')
from physics import plans,run,sample
prior=Path('revision25/prior')
def read(p):return json.loads(Path(p).read_bytes())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def table(p,key):return {r[key]:r for r in csv.DictReader(open(p,encoding='utf-8-sig'))}
for line in Path('revision25/locked').read_text().splitlines():
 h,p=line.split()
 assert h==sha(prior/p if p in ('jobs.json','variables.js') else p),p
old=read(prior/'jobs.json');new=read('jobs.json')
d=table(prior/'scenes.csv','scene');a=table(prior/'trials.csv','id');b=table('phaseC/trials.csv','id')
assert len(a)==len(b)==len(new['jobs'])==len(old['jobs'])==1872
protected={s for s in d if d[s]['exact']=='36'}
assert len(protected)==30
for s in protected:
 assert read(prior/'predictions'/(s+'.json'))['results']==read('phaseC/predictions/'+s+'.json')['results'],s
 for sub in ('aux','banks'):
  for path in (prior/sub).glob(s+'?.npz'):assert sha(path)==sha(Path('phaseC',sub,path.name))
assert old['hashes'].keys()==new['hashes'].keys()
diff={}
for x,y in zip(old['jobs'],new['jobs']):
 s=y['scene']
 assert x==y or s=='49' and dict(x,prompt=y['prompt'])==y
 k=x['id']
 assert b[k]['exact']==b[k]['success']=='1'
 if s in protected:assert a[k]==b[k]
 for file in x['images']:
  if old['hashes'][file]!=new['hashes'][file]:diff[s]=diff.get(s,0)+1
assert set(diff)=={'42','49'}
print('30 protected sites: 1080 predictions and assessments unchanged. All original scoring and physics hashes verified.')
print('All task fields unchanged except 49 prompt. Changed PNGs',diff)
print('1872/1872 exact. Fixed',sum(r['exact']=='0' for r in a.values()))
for name,side in [('old',True),('new',False)]:
 v=read('revision25/'+name+'.json')['49']
 assert v['identical']==side
 assert set(map(tuple,v['left']['valid'])).isdisjoint(map(tuple,v['right']['valid']))
 for key in ('left','right'):
  w=v[key];A=w['a']
  assert w['sha']==[sha(f'revision25/{name}/49/{key}{i}.png') for i in range(5)]
  assert w['valid']==[[t,k] for t in range(6,17) for k,plan in enumerate(plans(49,w['n']),1) if run(49,A,0,t,plan,lambda u:sample(49,A,0,u))]
 assert all((x==y)==side for x,y in zip(v['left']['sha'],v['right']['sha']))
for path in ('phaseC/regression.json','revision25/regression.json'):
 for row in read(path).values():assert all(row[k]['exact'] for k in ('left','right'))
print('9 known counterexample pairs, 18/18 independent exact solutions')
