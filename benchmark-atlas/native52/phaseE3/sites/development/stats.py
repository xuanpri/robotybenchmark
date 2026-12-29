from common import *
for sid in sys.argv[1:]:
 d=src('base',sid)
 print(sid)
 for g,ws in d.items():
  if not g.endswith('0'):continue
  print(g,' '.join('/'.join(''.join(hex(t)[2:] if t<16 else 'g' for t,k in w['valid'] if k==j) for j in range(1,3)) for w in ws))
