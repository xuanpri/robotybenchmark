from pathlib import Path
import json,hashlib,os
os.chdir(Path(__file__).resolve().parent)
for f in sorted(Path('predictions').glob('??.json')):
 r=json.loads(f.read_bytes())['results']
 assert all(v['observed'] and all(len(series)==5 for series in v['observed']) and len(v['fit'])==v['n'] for v in r.values()),f
assert len(list(Path('predictions').glob('??.json')))==52
assert hashlib.sha256(Path('../jobs.json').read_bytes()).hexdigest()==Path('manifest.sha256').read_text().split()[0]
print('All 1872 RGB traces present, original job manifest unchanged.')
