"""Recompute every v2.5 measurement from the published PNGs and archived depth passes."""
from score import *
import contextlib,io,shutil
P=Path('phaseA')
read=lambda p:json.loads(p.read_bytes())
archives=read(P/'release.json')
expected=read(P/'measurements.json')
previous=read(Path('revision25/prior/jobs.json'))
current=read(Path('jobs.json'))
assert len(current['jobs'])==len(previous['jobs'])==1872
updated=set(read(Path('revision25/notes.json')))
for a,b in zip(current['jobs'],previous['jobs']):assert a==dict(b,prompt=a['prompt']) and (a['prompt']==b['prompt'] or a['scene'] in updated)
assert {p.split('/')[1] for p,h in current['hashes'].items() if h!=previous['hashes'][p]}==updated
audit=P/'frozen-v25'
audit.mkdir(exist_ok=True)
for id,stage in sorted(archives.items()):
 s=int(id)
 shutil.copyfile(P/stage/(id+'.gz'),audit/(id+'.gz'))
 with contextlib.redirect_stdout(io.StringIO()):check(s,audit.name)
 records=load(audit.name,s)
 assert records==expected[id]['after'],id
 assert len(records)==summaries(records)['clear']==36,id
 for rec in records:
  assert rec['sha']==[current['hashes']['frames/'+rec['id'].replace('-','/')+'/'+str(j)+'.png'] for j in range(5)]
 print(id,'36/36',summaries(records)['minimum'],summaries(records)['ratio'])
print('52 scenes, 1872 trials, 9360 PNGs. All metrics match. 2 scenes revised.')
