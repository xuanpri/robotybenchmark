import os,json,hashlib,csv,ast
from pathlib import Path
from collections import Counter
os.chdir(Path(__file__).resolve().parent)
read=lambda f:json.loads(Path(f).read_bytes())
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
jobs=read('../jobs.json');manifest=jobs['hashes'];index={r['id']:r for r in jobs['jobs']}
scores=list(csv.DictReader(open('trials.csv',encoding='utf-8-sig')))
assert len(scores)==len(index)==len(set(r['id'] for r in scores))==1872
for r in scores:
    j=index[r['id']];earliest=min(t for t,k in j['valid'])
    seq=[int(r['start']),int(r['pick'])] if r['pick'] else None
    assert int(r['success'])==int(seq in j['valid'])
    assert int(r['exact'])==int(seq in j['valid'] and seq[0]==earliest)
    for f in j['images']:assert sha('../'+f)==manifest[f]
for sid,digest in read('prediction-hashes.json').items():assert digest==sha('predictions/'+sid+'.json')
print('1872 predictions, 9360 frozen image hashes, independent exact and feasible scoring OK')
from physics import plans,run,sample
for sid,v in read('verified.json').items():
    s=int(sid)
    assert not v['identical'] and all(a!=b for a,b in zip(v['left']['sha'],v['right']['sha']))
    for key in ['left','right']:
        w=v[key];a=w['a'];assert w['frames']==[sample(s,a,0,t) for t in (0,1,2,3,5)]
        assert w['sha']==[sha(f'aliases/{sid}/{key}{j}.png') for j in range(5)]
        valid=[[t,k] for t in range(6,17) for k,z in enumerate(plans(s,w['n']),1) if run(s,a,0,t,z,lambda x:sample(s,a,0,x))]
        assert valid and valid==w['valid']
    A,B=(set(map(tuple,v[k]['valid'])) for k in ('left','right'))
    assert not {a for a in A if a[0]==min(A)[0]} & {b for b in B if b[0]==min(B)[0]}
    assert v['disjoint']==A.isdisjoint(B)
    print(sid,len(A),len(B),'disjoint' if not A&B else 'earliest disjoint')
print('counterexample replays OK')
