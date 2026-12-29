from holdout import *
src=V.parent/'r5/test'
for sid in '02 20 28 32 49 50 52'.split():
 d=H/'base'/sid;d.mkdir(parents=True,exist_ok=True)
 for f in ['full','limited','worlds.json']+[str(i)+'.gz' for i in range(5)]:
  (d/f).symlink_to(os.path.relpath(src/'base'/sid/f,d))
 for eye in ['full','limited']:
  name=sid+'-'+eye+'.json'
  if sid=='50' and eye=='full':continue
  (H/name).write_bytes((src/name).read_bytes())
