"""E4 consolidated entry points. Reuse locked generator, renderer and visual workers."""
from holdout import *
import generate,latest,smoke,gates4
from pathlib import Path
import subprocess
def run():
 stage=sys.argv[1]
 if stage=='generate':
  # Use the same balancing bounds for all variable-phase mechanisms.
  body=(V/'generate.py').read_text().replace('if s in (25,31):flags','if s in (25,31,42):flags')
  assert 'if s in (25,31,42):flags' in body
  exec(compile(body,'generate.py','exec'),vars(generate))
  generate.envelope=latest.envelope
  generate.frame=smoke.trajectory42
  for sid in sys.argv[3:]:
   generate.build6(sid,int(sys.argv[2]))
   d=read(H/'base'/sid/'worlds.json')
   for old in ['test','confirm','smoke','followup','armtest','additional','gate-new','gate-final','door-new','pilot']:
    ref=V/old/'base'/sid/'worlds.json'
    if not ref.exists():continue
    for g,l in read(ref).items():
     assert all(z['a']!=w['a'] and z.get('seed')!=w['seed'] for z in l for w in d[g]),(sid,old)
 elif stage=='audit':
  for sid in sys.argv[2:]:gates4.checksite(sid)
 elif stage=='smoke':smoke.estimate()
 else:raise ValueError(stage)
if __name__=='__main__':run()
