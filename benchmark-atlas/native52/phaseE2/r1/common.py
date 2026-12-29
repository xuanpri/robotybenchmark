import sys,os
from pathlib import Path
V=Path(__file__).resolve().parent;R=V.parents[1]
os.chdir(R)
sys.path[:0]=[str(R/'phaseE1'),str(R/'phaseE2')]
from evidence import *
from pixels import rows,save,root
locked={r['id'] for r in rows('phaseE2/scenes.csv') if r['result']=='符合'}
assert len(locked)==12
sites=[f'{i:02}' for i in range(1,53) if f'{i:02}' not in locked]
def select(ids):
 assert set(ids)<=set(sites)
 return ids or sites
if __name__=='__main__':
 for sid in select(sys.argv[1:]):
  for pool in ['base','cross']:
   path=V/pool/sid;path.mkdir(parents=True,exist_ok=True)
   worlds=read(('worlds/' if pool=='base' else 'phaseD/worlds/')+sid+'.json')
   (path/'worlds.json').write_text(json.dumps(worlds))
