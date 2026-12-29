from pathlib import Path
p=Path('cycle.py')
s=p.read_text().replace('  if s==15:return .5+swing*math.cos(math.tau*(u+j*par[8]))',"""  if s==15:
   # Alternating one-way trains. The gate interlock sets the gap
   # between the clearing rear and the next arriving nose.
   release=6+k*period/bins
   if j==0:return .5+min(.06,(t-release-3.5)*swing-.116)
   return .5+max(-.08,(t-release+.45+(j-1)*par[8])*swing+.116)""")
p.write_text(s)
