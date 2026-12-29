"""Same-slot swap at round 1, same passive prefix. No query is sent."""
from audit import *
def dual():
 p={(x['scene'],x['group']):x for x in read(D/'pairs.json')}
 z={x['id']:x for x in read('jobs.json')['jobs']};rows=[];checks=[]
 for f in sorted((D/'contrast').glob('??.json')):
  sid=f.stem;data=read(f);assert len(data)==100
  index={(x['g'],x['i'],x['j']):x for x in data}
  assert len(index)==100 and all(x['same'] for x in data)
  worlds=read(D/'worlds'/f.name)
  for g,ws in worlds.items():
   pair=p[sid,g];src=D/('revised' if (D/'revised'/f.name).exists() else 'limited')/sid/g
   assert [w['index'] for w in ws]==list(range(5))
   for w in ws:
    k=w['index'];i=w['source'];uid=f'{sid}-{g}-{k}';ref=z[f'{sid}-{g}-{i}']
    rr=[index[g,k,j] for j in range(5)]
    views=[D/'contrast'/sid/g/str(k)/f'{j}.png' for j in range(5)]
    hist=[src/str(i)/f'{j}.png' for j in range(5)]
    assert all(sha(v.read_bytes())==r['sha'] for r,v in zip(rr,views))
    delta=[diff(img(v),img(h)) for v,h in zip(views,hist)]
    early=all(min(r['seen'])>=12 and sum(r['seen'])>=32 for r in rr[:4])
    hidden=sum(rr[-1]['seen'])==0 and views[-1].read_bytes()==hist[-1].read_bytes()
    alias=views[k].read_bytes()==hist[k].read_bytes()
    full=[Path('phaseA/d26/frames')/sid/g/str(k)/f'{j}.png' for j in range(5)]
    assert full[k].read_bytes()==Path(ref['images'][k]).read_bytes()
    # No metadata, researcher filenames, identities, target flags or past answers are part of the public key.
    public=dict(round=1,prior=[],receipt=[],legal=ref['plans'],low=ref['low'],high=ref['high'],times=OBS,goal=ref['prompt'])
    digest=sha(json.dumps(public,sort_keys=True).encode())
    checks.append(dict(id=uid,source=ref['id'],public=digest,fullAnchor=sha(full[k].read_bytes()),limitedAnchor=sha(views[k].read_bytes()),limitedReference=sha(hist[k].read_bytes())))
    rows.append(dict(id=uid,source=ref['id'],anchor=OBS[k],early=early,hidden=hidden,same=alias,delta=delta,passPixel=bool(early and hidden and alias and max(delta[:4])>=16)))
  print(sid,sum(r['passPixel'] for r in rows[-20:]),flush=True)
 save(D/'dual.json',rows);table(D/'dual.csv',rows);table(D/'prefix.csv',checks)
 print('done',len(rows),Counter(k for x in rows for k in ['early','hidden','same','passPixel'] if not x[k]))
if __name__=='__main__':dual()
