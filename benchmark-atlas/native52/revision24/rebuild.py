from pathlib import Path
import sys,time,shutil
sys.path.insert(0,str(Path('phaseC').resolve()))
from build import *
rules()
prior=Path('../revision24/prior/charts');prior.mkdir(exist_ok=True)
for s in ('20','02','21','23','25','31','28','24'):
 for n in '23':
  d='refit' if s in ('20','24','28') else 'revised' if s=='25' else 'charts'
  new=Path('../revision24',d,s+n)
  chart=Path('charts',s+n)
  if not (prior/(s+n)).exists():
   while not (new/'index.json').exists():time.sleep(2)
   chart.rename(prior/(s+n));new.rename(chart)
  if d=='refit':bank(chart)
  if s=='20':bank(Path('extra',s+n),'aux')
