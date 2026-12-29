from pathlib import Path
import json,hashlib,zipfile
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
core=[Path(n) for n in ('index.html','variables52.csv','variables52.json','variables.tsv','plan.csv','history.csv','protocol.md','README-atlas-design52.md','run.py','selftest.py','receive.py')]+sorted(Path('rules').glob('*.md'))
files=core+sorted(p for p in Path('frozen').rglob('*') if p.is_file() and p.suffix in ('.png','.md','.json','.txt','.log'))
m=Path('manifest.json');m.write_text(json.dumps({p.as_posix():digest(p)for p in files},indent=1))
for name,paths in [('atlas52-design',core),('atlas52-transfer',files+[m])]:
 dest=Path('../'+name+'.zip')
 with zipfile.ZipFile(dest,'w') as z:
  for p in paths:z.write(p,'design52/'+p.as_posix(),zipfile.ZIP_STORED if p.suffix=='.png' else zipfile.ZIP_DEFLATED)
 Path(str(dest)+'.sha256').write_text(digest(dest)+'  '+dest.name+'\n')
 print(dest,dest.stat().st_size)
