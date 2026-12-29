from audit import *
assert os.getenv('PHASE_D_PROFILE')=='fixed'
def rows(name):
 return list(csv.DictReader((D/name).open(encoding='utf-8-sig')))
summary=rows('scenes.csv');a=read(D/'pairs.json');c=read(D/'challenge.json');d=read(D/'dual.json')
assert len(summary)==52 and len(a)==208 and len(c)==len(d)==1040
assert all(x['passPixel'] and not x['fixed'] and x['roundBest']<9 for x in a)
assert all(x['same'] and not x['A'] and not x['B'] for x in c) and all(x['passPixel'] for x in d)
assert {x['id'] for x in c}=={x['id'] for x in d}
assert {x['id'] for x in c if not x['passD']}=={i for r in summary for i in json.loads(r['fail'].replace("'",'"'))}
assert len(rows('events.csv'))==len(rows('base/N.csv'))==len(rows('base/P.csv'))==936
assert all(min(int(r['n0']),int(r['n1']))>=3 for r in summary)
assert all(x['regression'] in ('','36') for x in rows('regress.csv'))
assert all(int(r['images'])==5*int(r['round']) for r in rows('payloads.csv')) and len(rows('payloads.csv'))==3744
before=read(D/'before/jobs.json');current=read('jobs.json')
assert Path('jobs.json').read_bytes()==(D/'before/jobs.json').read_bytes()
assert current['hashes']==before['hashes']
assert all(x==dict(y,valid=x['valid']) for x,y in zip(before['jobs'],current['jobs']))
scheduled=read(D/'full-schedule.json')
assert len(scheduled['jobs'])==1872
m={j['id']:j for j in current['jobs']}
for j in scheduled['jobs']:
 assert j==dict(m[j['id']],chain=j['chain'],round=j['round'])
for sid,h in read(D/'controlled/public-equipment.json').items():
 for pool in ['base','cross']:
  for g,ws in read(D/'controlled'/pool/f'{sid}.json').items():
   for w in ws:
    assert [v[2] for v in w['a']]==h[:w['n']]
    if pool=='base':assert len(w['logs'])==len(w['valid']) and all(w['logs'])
for item in a:
 for uid in item['pair']:
  p=Path('frames',uid.replace('-','/'))
  for k in range(5):assert (D/item['folder']/Path(*p.parts[1:])/f'{k}.png').is_file()
print('Controlled profile, schedule, logs, input manifests and all evidence tables consistent')
print('Restricted residuals',Counter(x['id'][:2] for x in c if not x['passD']))

if os.getenv('PHASE_D_PROFILE')=='fixed':
 assert all(x['passD'] and x['C']==1 for x in c)
 assert all(int(x['D'])==20 and int(x['crossGroups'])==4 for x in summary)
 prior=rows('refine/before/scenes.csv')
 unchanged=[x for x in prior if int(x['D'])==20]
 assert len(unchanged)==38 and all(x in summary for x in unchanged)
 print('Full fixed-time gate 1040/1040. All 38 previously accepted rows unchanged.')
