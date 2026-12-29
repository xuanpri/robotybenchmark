import sys
sys.path.insert(0,' .'.strip())
from build import *
rules()
for s in sys.argv[1:]:
 for n in '23':bank(Path('../revision24','revised' if s in ('24','25') else 'charts',s+n))
