"""Offline evidence checks, outside the visual worker."""
import sys,os,json,hashlib
from pathlib import Path
E=Path(__file__).resolve().parent
R=E.parent
os.chdir(R)
os.environ['PHASE_D_PROFILE']='fixed'
sys.path.insert(0,str(R/'phaseD'))
from audit import read,D,sha,table,proj,opts
def folder(sid,cross):
 if (E/'approved'/sid).exists():return E/('cross' if cross else 'base')
 return D/('contrast' if cross else 'revised' if (D/'revised'/f'{sid}.json').exists() else 'limited')
def cases(sid):
 jobs=read('jobs.json')
 labels={j['id']:j for j in jobs['jobs'] if j['scene']==sid}
 for cross in [False,True]:
  base=folder(sid,cross)
  eyes={(q['g'],q['i'],q['j']):q for q in read(base/(sid+'.json'))}
  worlds=read((D/'worlds' if cross else Path('worlds'))/(sid+'.json'))
  hashes={j['id']:j['sha'] for j in read(f'phaseA/d26/{sid}.json')} if cross else {}
  for g,ws in worlds.items():
   for i,w in enumerate(ws):
    uid=f'{sid}-{g}-{i}';label=labels[f"{sid}-{g}-{w['source']}"] if cross else labels[uid]
    assert i==w['index'] and w['n']==int(g[1]) and w['p']==int(g[-1])
    paths=[base/sid/g/str(i)/f'{t}.png' for t in range(5)]
    obs=[eyes[g,i,t] for t in range(5)]
    full=hashes[uid] if cross else [jobs['hashes'][p] for p in label['images']]
    yield 'cross' if cross else 'base',uid,'\n'.join(label['prompt']).replace('全景','第一人称画面'),paths,obs,w,full
if __name__=='__main__':
 import collections,cv2,numpy as np
 rows=[];clashes=[]
 for s in range(1,53):
  sid=f'{s:02}';aliases=collections.defaultdict(list);late=collections.defaultdict(set)
  for pool,uid,text,paths,obs,w,full in cases(sid):
   assert all(q['same'] and q['sha']==sha(p.read_bytes()) for q,p in zip(obs,paths))
   assert all(min(q['seen'])>=12 and sum(q['seen'])>=32 for q in obs[:4]) and not sum(obs[-1]['seen'])
   _,g,i=uid.split('-')
   root=Path('frames') if pool=='base' else Path('phaseA/d26/frames')
   assert full==[sha((root/sid/g/i/f'{t}.png').read_bytes()) for t in range(5)]
   late[g].add(obs[-1]['sha'])
   aliases[(text,*(q['sha'] for q in obs))].append((pool,uid,proj(w,early=True)))
   rows.append(dict(pool=pool,id=uid,full=full,limited=[q['sha'] for q in obs],visible=[q['seen'] for q in obs]))
  assert all(len(h)==1 for h in late.values())
  for vs in aliases.values():
   if not set.intersection(*(v[-1] for v in vs)):clashes.append(str(vs))
  print(sid,len(aliases),len(clashes),flush=True)
 assert len(rows)==2912
 table(E/'alignment.csv',rows)
 (E/'conflicts.json').write_text(json.dumps(clashes,indent=1))
