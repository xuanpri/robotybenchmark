from common import *
d=V.parent/'regression4'
assert set((V/'dev/checked.log').read_text().split())==set(sites)
assert 'A-E3 passed 56 18 2' in (V/'dev/01.log').read_text()
for sid in sites:
 g=read(d/f'results/{sid}/gates.json')
 assert not g['fail'] and len(g['pairs'])==48,(sid,list(g['fail']))
 assert all(r['weak']=='[]' for r in rows(d/f'checks/{sid}-regions.csv'))
 a=rows(d/f'checks/{sid}.csv')
 assert len(a)==56 and all(r['p']==r['detected'] for r in a),sid
print('52 sites, 2912 development and diagnostic questions per view, no flags.')
