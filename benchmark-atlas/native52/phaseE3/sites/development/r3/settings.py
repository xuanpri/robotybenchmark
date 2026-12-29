from r3 import *
import ast
p=read(old/'params.json')
for file in ['quick.log','reg.log','q18.log','d22.log','d41b.log','hunt3.log']:
 for row in (V/file).read_text().splitlines():
  if row[3:6]=='(0,':p[row[:2]]=ast.literal_eval(row[3:])[1]
p['41']=p['41'][:6]
p['49']=[1,11.75,[True,0],[False,0],0,10,[False,1],[True,0],11,2,1.8]
p['25']=[1.15,-4,1.2,-.011]
p['52']={k:ast.literal_eval(next(l[4:] for l in (V/'mix.log').read_text().splitlines() if l.startswith(k+' 0 '))) for k in '23'}
for sid in ['15','36']:
 p[sid]={k:ast.literal_eval(next(l[5:] for l in (V/'split.log').read_text().splitlines() if l.startswith(sid+' '+k+' (0,')))[1] for k in '23'}
(V/'params.json').write_text(json.dumps(p,indent=1,sort_keys=True))
