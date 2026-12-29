from eyes import *
from scoreutil import *
def run():
 ed={x['scene']+x['group']:x for x in eyes('limited')}
 ed.update({x['scene']+x['group']:x for x in eyes('revised')})
 table(D/'limited.csv',list(ed.values()))
 src=read('jobs.json');jobs={x['id']:x for x in src['jobs']};order=read(D/'order.json')
 results=[];events=[]
 for s in range(1,53):
  sid=f'{s:02}';folder='revised' if (D/'revised'/(sid+'.json')).exists() else 'limited'
  m=read(D/folder/(sid+'.json'));index={(x['g'],x['i'],x['j']):x for x in m}
  stage=read('phaseA/release.json')[sid]
  masks={(x['g'],x['i'],x['j']):x for x in json.loads(gzip.decompress(Path('phaseA',stage,sid+'.gz').read_bytes()))}
  sh=read(D/'shuffled'/(sid+'.json'))['results']
  for x in read(D/'base/groups.json'):
   if x['scene']!=sid:continue
   g=x['group'];r=ed[sid+g]
   group=[jobs[f'{sid}-{g}-{i}'] for i in range(9)]
   a,b=[jobs[k] for k in x['pair']]
   assert all(a[k]==b[k] for k in ('prompt','plans','low','high'))
   delta=[];hashes=[]
   for j in group:
    files=[D/folder/sid/g/str(j['world'])/f'{k}.png' for k in range(5)]
    j['l']=[sha(q.read_bytes()) for q in files]
    assert j['l']==[index[g,j['world'],k]['sha'] for k in range(5)]
    j['eye']=files
    j['sc']=order[sid].index(j['world'])
    j['ablation']=(sh[j['id']]['start'],sh[j['id']]['pick'])
    if g.endswith('1'):
     prev=jobs[j['id'].replace('P1','P0')];fy=[];ly=[];xy=[]
     for k in range(4):
      fy.append(diff(img(j['images'][k]),img(prev['images'][k])))
      ly.append(diff(img(files[k]),img(str(files[k]).replace('D1P1','D1P0'))))
      d=cv2.absdiff(img(j['images'][k]),img(prev['images'][k])).max(2).ravel()>10
      xy.append([int(d[np.union1d(pixels(v),pixels(z))].sum()) for v,z in zip(masks[g,j['world'],k]['spans'],masks[g[:-1]+'0',j['world'],k]['spans'])])
     events.append(dict(id=j['id'],full=fy,limited=ly,objects=xy,weak=[i for i,z in enumerate(zip(*xy)) if max(z)<16]))
   delta=[diff(img(l),img(r)) for l,r in zip(a['eye'],b['eye'])]
   complete=r['full']==45 and r['early']==36 and r['hidden']==0 and r['distinct']==1 and max(delta[:4])>=16 and delta[4]==0 and max(x['delta'][:4])>=16 and x['delta'][4]>=16
   for key in ['eye']: 
    for j in group:j.pop(key)
   # Same empty history in the first slot. Do not compare different H1 prefixes as identical.
   results.append(dict(**x,folder=folder,limited=delta,passPixel=bool(complete),limitedBest=[best(group,lambda j:j['l'][k]) for k in range(5)],historyBest=best(group,lambda j:tuple(j['l'])),unorderedBest=best(group,lambda j:tuple(sorted(j['l']))),roundBest=best(group,lambda j:j['sc']//3),chainBest=best(group,lambda j:j['sc']%3),shuffle=sum(j['ablation'] in opts(j) for j in group),shuffleExact=sum(j['ablation'] in proj(j,early=True) for j in group),sharedTime=common([a,b],'time'),sharedPlan=common([a,b],'plan'),projections=[dict(id=j['id'],first=sorted(proj(j,'first')),continuations={k:next([t,idx,j['plans'][idx-1]] for t,idx in j['valid'] if j['plans'][idx-1][0]==k) for k in proj(j,'first')}) for j in [a,b]]))
  print(sid,sum(x['passPixel'] for x in results[-4:]),flush=True)
 save(D/'pairs.json',results);table(D/'pairs.csv',results);table(D/'events.csv',events)
 print('early weak',Counter(x['id'][:2] for x in events if x['weak']),'Limited weak',Counter(x['id'][:2] for x in events if max(x['limited'])<16))
if __name__=='__main__':run()
