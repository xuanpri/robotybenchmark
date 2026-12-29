"""Offline fixture. No network or API credentials needed."""
import tempfile
import run
from pathlib import Path
run.verify()
config=dict(ids='27,36',model='offline-fixture')
with tempfile.TemporaryDirectory() as name:
 folder=Path(name)
 def mock(config,parts,key):
  assert len([x for x in parts if isinstance(x,Path)]) in (5,10,15)
  return dict(id=str(len(list(folder.glob('*.json')))),model='offline-fixture',status='completed',output=[dict(content=[dict(type='output_text',text='1 7')])])
 run.ask=mock
 run.os.environ['ATLAS_API_KEY']='OFFLINE'
 assert run.process(folder,config,'live',2)['responses']==2
 assert run.process(folder,config,'live')['valid']==144
 assert run.process(folder,config,'audit')['pairs']==72
 p=next(folder.glob('*-r3.json'));r=run.read(p);r['items'][0]='corrupt';run.save(p,r)
 try:run.process(folder,config,'audit')
 except SystemExit as e:assert str(e).startswith('Input mismatch')
 else:raise AssertionError('tamper check')
 print('Offline fixture passed. No model scores.')
