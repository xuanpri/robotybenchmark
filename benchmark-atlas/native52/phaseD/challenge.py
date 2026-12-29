from audit import *
import gzip
sys.path.insert(0,'phaseA')
from score import load
from phaseB import audit as body
def score(scoped=False):
 rows=[];src=read('jobs.json');jobs={j['id']:j for j in src['jobs']}
 for file in sorted((D/'worlds').glob('??.json')):
  sid=file.stem;s=int(sid);ws=read(file);path=Path('phaseA/d26')/sid
  from regress import regression,refined
  if scoped and not refined(sid):
   rows.extend(x for x in read(D/'refine/before/challenge.json') if x['id'][:2]==sid)
   continue
  if not path.with_suffix('.json').exists() or not (D/'raw'/f'{sid}.json.gz').exists():continue
  data=json.loads(gzip.decompress((D/'raw'/f'{sid}.json.gz').read_bytes()))
  mm={x['id']:x for x in load('d26',s)}
  probe=read(path.with_suffix('.probe'))
  pred=D/'predictions'/file.name
  extension=regression(sid)==36
  if extension:pred=D/'extended'/file.name
  if refined(sid):
   assert extension, 'Main set regression failed: '+sid
   pred=D/'refine/cross'/file.name
   assert read(pred)['key']==read(D/'refine/base'/file.name)['key']
  pp=read(pred)['results'];assert len(pp)==20
  basepred=read(D/'predictions'/file.name)['results']
  for g,worlds in ws.items():
   for w in worlds:
    k=w['index'];ident=f'{sid}-{g}-{k}';j=jobs[f"{sid}-{g}-{w['source']}"]
    m=mm[ident];q=[x for x in probe if x['i']==k and x['g']==g]
    assert len(q)==5 and not opts(j)&opts(w)
    a=list(m['marks'])
    if not all(z['pose'] and z['staticOK'] and z['restore'] and min(z['visible'])>=12 and sum(z['visible'])>=32 for z in q):a.append('还原或可见')
    raw=[x for x in data['frames'] if x['id']==ident]
    b,peak=body.check(s,raw,w,m,data['native'])
    p=pp.get(ident,{});pair=(p.get('start'),p.get('pick'))
    d=[diff(img(f),img(path.parent/'frames'/sid/g/str(k)/f'{h}.png')) for h,f in enumerate(j['images'])]
    same=m['sha'][k]==src['hashes'][j['images'][k]]
    exact=pair in opts(w) and pair[0]==min(opts(w))[0]
    rawpred=basepred[ident]
    original=(rawpred['start'],rawpred['pick'])
    rows.append(dict(id=ident,policy='refined' if refined(sid) else 'extended' if extension else 'v25',frozenC=int(original in opts(w) and original[0]==min(opts(w))[0]),source=j['id'],anchor=w['anchor'],A=a,B=b,C=int(exact) if p else -1,success=int(pair in opts(w)),predicted=pair,valid=w['valid'],delta=d,same=int(same),passD=int(not a and not b and exact and same and max(d[:4])>=16)))
  r=[x for x in rows if x['id'][:2]==sid];print(sid,len(r),sum(x['passD'] for x in r),*[sum(bool(x[f]) for x in r) for f in ['A','B']],sum(x['C']!=1 for x in r),sum(not x['same'] for x in r),flush=True)
 save(D/'challenge.json',rows);table(D/'challenge.csv',rows)
if __name__=='__main__':
 if '--repaired' in sys.argv:assert os.getenv('PHASE_D_PROFILE')=='fixed'
 score('--repaired' in sys.argv)
