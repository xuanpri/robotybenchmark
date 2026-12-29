from pathlib import Path
import json
for x in sorted(Path('phaseA/after').glob('*.probe')):
 a=json.loads(x.read_text());p=x.with_suffix('.json')
 if not p.exists():continue
 def m(p):
  d=json.loads(p.read_text());t=[o for w in d for o in w['objects']]
  return [min(min(o['area']) for o in t),round(min(min(o['ratio']) for o in t)*100),sum('不足12' in o['marks'] for o in t),sum('变化弱' in o['marks'] for o in t),sum(len(o['marks']) for o in t)]
 print(x.stem,*m(Path('phaseA/before',p.name)),'->',*m(p),sum(not(z['staticOK'] and z['pose'] and z['restore']) for z in a),min(min(z['visible']) for z in a))
