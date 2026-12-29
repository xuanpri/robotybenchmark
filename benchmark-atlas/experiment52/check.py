from pathlib import Path
import json,sys,hashlib
from collections import defaultdict
def scan():
 for s in sorted(Path('frames').glob('??')):
    files=list(s.glob('*/*/audit.json'))
    if len(files)<36:continue
    rows=[json.loads(p.read_text()) for p in files]
    if any('mask' not in r[0] for r in rows):continue
    print(s.name,*[sum(test(r) for r in rows) for test in [
      lambda r:min(min(x['mask']) for x in r)<12,lambda r:sum(x['motion']>=64 for x in r[1:4])<2,lambda r:any(x['first']<32 for x in r[:4]),lambda r:r[4]['first']>0]],
      min(min(x['mask']) for r in rows for x in r),max(r[-1]['first'] for r in rows))
if __name__=='__main__':scan()
