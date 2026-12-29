from evidence import *
import csv
def rows(file):
 return list(csv.DictReader((E/file).open(encoding='utf-8-sig')))
def keyed(name):
 rr=rows(name)
 assert len(rr)==2912
 return {(x['pool'],x['id']):x for x in rr}
images=keyed('alignment.csv');scores=keyed('scores.csv');full=keyed('full.csv')
assert images.keys()==scores.keys()==full.keys() and len(images)==2912
assert len(rows('pairs.csv'))==1248
assert not read(E/'conflicts.json')
for sid in [f'{i:02}' for i in range(1,53)]:
 result=read(E/f'results/{sid}.json')
 assert result['camera']==('optics' if folder(sid,False).parent==E else 'charts')
 for k,uid,text,paths,obs,w,_ in cases(sid):
  r=scores[k,uid];q=result[k][uid];v=full[k,uid]
  assert (int(v['start']),int(v['plan'])) in proj(w,early=True)
  assert r['key']==result['key'] and int(r['earliest'])==int((q['start'],q['pick']) in proj(w,early=True))
  assert (E/r['folder']).resolve()==paths[0].parent.resolve()
  assert all(p.is_file() for p in paths)
print('Verified 52 L2 sites, 2912 aligned Limited and Full scores, 1248 pair checks')
