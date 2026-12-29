import csv,json,hashlib,io,zipfile,subprocess,sys
from pathlib import Path
with zipfile.ZipFile('atlas52-e4.zip') as z:
 assert not z.testzip()
 assert not any(n.endswith(('.png','.jpg','.mp4','.webp')) for n in z.namelist())
 d=json.loads(z.read('jobs.json'))
 jobs=d['jobs']; assert len(jobs)==1872
 lookup={j['id']:j for j in jobs}
 assert len(lookup)==1872
 for j in jobs:
  if j['group'].endswith('P1'):
   o=lookup[j['id'].replace('P1','P0')]
   assert not any(t in j['valid'] for t in o['valid'])
   for k in ['prompt','low','high','plans','chain','round']:assert o[k]==j[k]
 print('936 pairs: disjoint, same prompt, schedule, options and range',flush=True)
def csvrows(z,name):return list(csv.DictReader(io.StringIO(z.read(name).decode('utf-8-sig'))))
for view in ('full','limited'):
 p=next(Path('新机 lab').glob('mock-results-'+view+'-*.zip'))
 with zipfile.ZipFile(p) as z:
  cfg=json.loads(z.read('config.json'))
  assert cfg['mock'] and cfg['view']==view and json.loads(z.read('status.json'))==dict(expected=1872,received=1872,parsed=1872,complete=True)
  assert len(csvrows(z,'summary.csv'))==52*4*4
  rows=csvrows(z,'predictions.csv');assert len(rows)==1872
  for r,j in zip(rows,jobs):
   assert j['id']==r['id'] and r['view']==view and r['parsed']=='1'
   t=min(a for a,b in j['valid'])
   assert int(r['hit'])==([t,1] in j['valid']) and int(r['time_hit'])==(t==8) and int(r['mae'])==abs(t-8) and int(r['success'])==([8,1] in j['valid']) and int(r['exact'])==([8,1] in j['valid'] and t==8)
   obj=json.loads(z.read(j['id']+'.json'))
   assert obj['images']==[x.replace('/full/','/'+view+'/') for x in j['images']]
  print(view,'1872 individual records and scores, 832 summaries OK',flush=True)
  with open(view+'.log','w') as f: subprocess.run([sys.executable,'-I','atlas52-e4.zip','--rescore',str(p)],stdout=f,check=True)
  out=next(Path('rescore').glob('*/'+p.name))
  with zipfile.ZipFile(out) as w:
   for name in ['predictions.csv','summary.csv','status.json','config.json']:assert z.read(name)==w.read(name)
   print(view,'return transfer and independent rescore byte-identical',flush=True)
