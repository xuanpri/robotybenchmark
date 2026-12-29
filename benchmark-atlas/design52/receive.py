"""Verify a returned run against the local frozen version. No networking."""
import sys,zipfile,hashlib,json,re,subprocess,tempfile,shutil
from pathlib import Path
src=Path(sys.argv[1]).resolve()
if len(sys.argv)!=3 or hashlib.sha256(src.read_bytes()).hexdigest()!=sys.argv[2]:raise SystemExit('Check archive SHA-256')
import run
run.verify()
with zipfile.ZipFile(src) as z:
 names=z.namelist()
 configs=[n for n in names if re.fullmatch('runs/[a-zA-Z0-9_-]+/config.json',n)]
 run.need(len(configs)==1 and len(names)==len(set(names)),'Archive layout')
 rid=configs[0].split('/')[1];folder=Path('runs')/rid
 run.need(not folder.exists(),'Local run already exists. Use a fresh copy of the transfer package.')
 config=json.loads(z.read(configs[0]))
 run.need(config['run_id']==rid and config['version']==run.sha(Path('manifest.json').read_bytes()),'Configuration mismatch')
 allowed={r['trial_id']+'.json' for r in run.select(config['ids'])}|{'config.json','errors.jsonl','environment.txt','status.json','summary.csv','trials.csv','pairs.csv'}
 run.need(all(n==str(folder)+'/'+Path(n).name and Path(n).name in allowed for n in names),'Unexpected entry')
 run.need(sum(i.file_size for i in z.infolist())<512*1024**2,'Archive too large')
 folder.parent.mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(dir=folder.parent) as temp:
  d=Path(temp)/rid;d.mkdir()
  for n in names:
   if n.endswith(('.json','.jsonl','.txt')):(d/Path(n).name).write_bytes(z.read(n))
  status=run.process(d,config,'audit')
  d.rename(folder)
 print('Recomputed locally:',folder)
 if not status['complete']:raise SystemExit(2)
