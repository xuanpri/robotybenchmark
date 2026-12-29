import zipfile,json,subprocess,hashlib,sys
from pathlib import Path
p=next(Path().glob('results-full-*.zip'))
def run(*args):
 return subprocess.run([sys.executable,'-I','atlas52-e4.zip',*args],capture_output=True,text=True)
for kind in ('version','request','partial'):
 with zipfile.ZipFile(p) as z, zipfile.ZipFile(kind+'.zip','w') as bad:
  for name in z.namelist():
   b=z.read(name)
   if name=='config.json' and kind=='version':
    b=json.dumps(dict(json.loads(b),version='wrong')).encode()
   if name=='01-N3D1P1-1.json':
    if kind=='request':b=json.dumps(dict(json.loads(b),request_hash='wrong')).encode()
    if kind=='partial':continue
   bad.writestr(name,b)
 res=run('--rescore',kind+'.zip')
 print(kind,res.returncode)
 assert res.returncode==(2 if kind=='partial' else 1)
assert run('--scenes','53','--check').returncode==1
print('out-of-scope blocked')
