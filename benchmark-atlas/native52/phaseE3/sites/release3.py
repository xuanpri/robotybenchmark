from r3 import *
from compare3 import compare
from audit_release import validate
def verify():
 assert sorted((V/'pixel3.log').read_text().split())==target
 assert sorted((V/'fixed3.log').read_text().split())==target
 assert [x.split()[0] for x in (V/'cert3.log').read_text().splitlines() if ' OK ' in x]==target
 for eye in ('full','limited'):
  before=read(old/f'jobs-{eye}.json');after=read(V/f'jobs-{eye}.json')
  assert before['hashes']==after['hashes']
  assert len(before['jobs'])==len(after['jobs'])==1872
  for w,z in zip(before['jobs'],after['jobs']):
   assert all(z[k]==w[k] for k in w if k!='valid')
  print(eye,len(after['hashes']),'image hashes unchanged. Public inputs and schedules unchanged.')
 total=0
 for sid in target:
  d=V/'results'/sid;g=read(d/'gates.json')
  assert not g['fail'] and len(g['records'])==56
  assert all(x['correct']=='1' for x in rows(d/'scores.csv'))
  vals=[r for r in rows(V/'archive.csv') if r['id']==sid]
  total+=int(vals[0]['branches'])
 print(len(target),'sites,',total,'candidates')
 compare()
 validate()
if __name__=='__main__':verify()
