from common import *
for sid in sites:
 if sid in revised:continue
 for pool in ['base','cross']:
  out=V/pool/sid;out.mkdir(exist_ok=True,parents=True)
  for k in [str(j)+'.gz' for j in range(5)]+['full','limited']:
   if (Z/pool/sid/k).exists() and not (out/k).exists():(out/k).symlink_to(os.path.relpath(Z/pool/sid/k,out))
  (out/'worlds.json').write_text(json.dumps(src(pool,sid)))
