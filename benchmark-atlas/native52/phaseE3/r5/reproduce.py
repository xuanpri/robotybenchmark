"""Run the original R4 failures from immutable RGB, geometry and masks."""
from holdout import *
from domain import affected
base=V.parent/'r4/test'
assert H.name=='reproduced'
for sid in affected:
 src=base/'base'/sid;dest=H/'base'/sid
 dest.mkdir(exist_ok=True,parents=True)
 for item in ['worlds.json','full','limited']+[str(i)+'.gz' for i in range(5)]:
  f=dest/item
  if not f.exists():f.symlink_to(os.path.relpath(src/item,dest))
  assert f.resolve()==(src/item).resolve()
if len(sys.argv)>1:
 for sid in affected:
  for e in ['full','limited']:
   name=sid+'-'+e+'.json'
   new=read(H/name);old=read(base/name)
   assert len(new)==36
   assert all(all(new[u].get(k)==old[u].get(k) for k in ['answer','event','hashes']) for u in old)
  assert read(H/'base'/sid/'checks.json')['fail']==read(base/'base'/sid/'checks.json')['fail']
 print('16/16 original stage failure sets reproduced, all 1,152 view-specific predictions and hashes matched.')
