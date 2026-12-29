from audit import *
def csvrows(p):return list(csv.DictReader(open(p,encoding='utf-8-sig')))
a=read(D/'pairs.json');c=read(D/'challenge.json');assert len(c)==1040 and all(x['C']>=0 for x in c)
n=csvrows(D/'base/N.csv');p=csvrows(D/'base/P.csv');e=csvrows(D/'events.csv')
jobs={j['id']:j['valid'] for j in read('jobs.json')['jobs']}
dual={x['id']:x for x in read(D/'dual.json')}
assert len(dual)==1040
old={x['id']:x['predicted'] for x in read(D/'refine/before/challenge.json') if not x['passD']}
for x in c:
 if x['id'] in old:x['previous']=old[x['id']]
 x['limited']=dual[x['id']]['delta']
 x['passD']=int(x['passD'] and dual[x['id']]['passPixel'])
scenes=[]
for r in csvrows('phaseA/scenes.csv'):
 sid=r['scene'];u=[x for x in a if x['scene']==sid];v=[x for x in c if x['id'][:2]==sid]
 assert len(u)==4 and len(v)==20
 counts=[sum(int(x['early']) for x in n if x['scene']==sid and x['group'][-1]==m) for m in '01']
 scenes.append(dict(scene=sid,name=r['name'],camera=u[0]['folder'],n0=counts[0],n1=counts[1],pEffect=sum(int(x['changed']) for x in p if x['scene']==sid),pWeak=sum(x['weak']!='[]' for x in e if x['id'][:2]==sid),pair=sum(x['passPixel'] for x in u),forcedFirst=sum(not x['shared'] for x in u),shuffle=sum(x['shuffleExact'] for x in u),A=sum(not x['A'] for x in v),B=sum(not x['B'] for x in v),C=sum(x['C'] for x in v),D=sum(x['passD'] for x in v),crossGroups=sum(all(x['passD'] for x in v if x['id'].split('-')[1]==q['group']) for q in u),fail=[x['id'] for x in v if not x['passD']]))
table(D/'scenes.csv',scenes)
for k in ['pair','forcedFirst','shuffle','A','B','C','D','crossGroups']:print(k,sum(x[k] for x in scenes))
print('N min',min(x['n0'] for x in scenes),min(x['n1'] for x in scenes),'frozen',sum(x['frozenC'] for x in c),'correct',sum(x['success'] for x in c),'anchors',sum(x['same'] for x in c))
print('all',sum(x['D']==20 for x in scenes),'remaining',[(x['scene'],20-x['D']) for x in scenes if x['D']!=20])
html=(D/'template.html').read_text().replace('/*DATA*/',json.dumps([scenes,a,c,jobs],ensure_ascii=False))
(D/'review.html').write_text(html)
