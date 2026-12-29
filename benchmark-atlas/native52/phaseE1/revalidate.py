"""Replay the existing A/B tests on all 52 sites and rescore the frozen Full policy."""
from evidence import *
sys.path.insert(0,str(D/'refine'))
from regress import regression,refined
DIR=D/"refine"
sites=[f"{i:02}" for i in range(1,53)]
import os,sys,shutil,tempfile,gzip
os.environ['PHASE_D_PROFILE']='fixed'
sys.path.insert(0,str(R/'phaseD'))
from audit import *
from phaseB import audit as body
from phaseA.check import check as original
from testA import check as extra
from scoreutil import load
def check():
 original_jobs=read('jobs.json')
 labels={j['id']:j for j in original_jobs['jobs']}
 rows=[]
 for sid in sites:
  cache=E/'regression'/f'{sid}.json'
  cache.parent.mkdir(exist_ok=True)
  if '--resume' in sys.argv and cache.exists() and not (E/'approved'/sid).exists():
   rows.extend(read(cache));continue
  s=int(sid);stage=read('phaseA/release.json')[sid]
  previous=read('phaseD/refine/before/challenge.json')
  for base in (True,False):
   folder=Path('phaseA')/(stage if base else 'd26')
   scenes=read(('worlds/' if base else 'phaseD/worlds/')+sid+'.json')
   raw=json.loads(gzip.decompress(Path('phaseB/raw' if base else 'phaseD/raw',sid+'.json.gz').read_bytes()))
   eyes=Path('phaseD')/('contrast' if not base else 'revised' if Path('phaseD/revised',sid+'.json').exists() else 'limited')
   eyes=__import__('evidence').folder(sid,not base)
   eye={(q['g'],q['i'],q['j']):q for q in read(eyes/(sid+'.json'))}
   with tempfile.TemporaryDirectory() as tmp:
    shutil.copyfile(folder/(sid+'.gz'),Path(tmp,sid+'.gz'))
    Path(tmp,'frames').symlink_to(R/'frames' if base else R/'phaseA/d26/frames')
    (original if base else extra)(s,tmp)
    stats=load(tmp,s)
   assert len(stats)==(36 if base else 20)
   for m in stats:
    uid=m['id'];_,g,k=uid.split('-');k=int(k);w=scenes[g][k]
    assert not m['marks'] and w['index']==k
    flags,peak=body.check(s,[x for x in raw['frames'] if x['id']==uid],w,m,raw['native'])
    assert not flags,(uid,flags)
    if base:
     assert m['sha']==[original_jobs['hashes'][x] for x in labels[uid]['images']]
     assert w['valid']==(old_valid(s,w) if s in (27,36) else evaluate(s,w['a'],w['p']))
     assert w['a']==scenes[g[:-1]+'0'][k]['a'] and w['a'][:2]==scenes['N2'+g[2:]][k]['a']
    else:
     src=labels[f"{sid}-{g}-{w['source']}"]
     assert opts(w).isdisjoint(opts(src))
     assert m['sha'][k]==original_jobs['hashes'][src['images'][k]]
     assert max(diff(img(src['images'][t]),img(folder/'frames'/sid/g/str(k)/f'{t}.png')) for t in range(4))>=16
    for t in range(5):
     e=eye[g,k,t];p=eyes/sid/g/str(k)/f'{t}.png'
     assert e['same'] and e['sha']==sha(p.read_bytes())
     if t<4:assert min(e['seen'])>=12 and sum(e['seen'])>=32
     else:assert sum(e['seen'])==0
    rows.append(dict(pool='base' if base else 'cross',id=uid,A='pass',B='pass',peak=peak,full=m['sha'],limited=[eye[g,k,t]['sha'] for t in range(5)]))
   if base:
    for g,ws in scenes.items():
     assert not common(ws)
     for j in ws:j['plans']=labels[sid+'-'+g+'-'+str(j['index'])]['plans']
     assert len({eye[g,k,4]['sha'] for k in range(9)})==1
     for k in range(9):
      assert (eye[g,k,4]['sha']==eye[g,0,4]['sha'])
     if g[1]=='3':
      assert sum(not {(t,j['plans'][idx-1][0]) for t,idx in proj(j,early=True)}&{(t,l['plans'][idx-1][0]) for t,idx in proj(l,early=True)} for j,l in zip(ws,scenes['N2'+g[2:]]))>=3
  cache.write_text(json.dumps(rows[-56:]))
 assert len(rows)==2912
 table(E/'observations.csv',rows)
 print('A/B and unchanged D visual inputs verified for',len(rows),'trials')
check()
rows=[]
for sid in sites:
 extension=regression(sid)==36
 for pool in ['base','cross']:
  path=(R/'phaseC' if pool=='base' else D)/'predictions'
  if extension:path=D/('regression' if pool=='base' else 'extended')
  if refined(sid):path=D/'refine'/pool
  preds=read(path/(sid+'.json'))['results']
  for k,uid,_,_,_,w,_ in cases(sid):
   if k!=pool:continue
   q=preds[uid]
   assert (q['start'],q['pick']) in proj(w,early=True),(uid,k,q)
   rows.append(dict(pool=k,id=uid,file=str(path.relative_to(R) if path.is_absolute() else path),start=q['start'],plan=q['pick']))
assert len(rows)==2912
table(E/'full.csv',rows)
print('Full 2912/2912 earliest')
