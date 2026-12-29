from solve import *
import time
todo=sys.argv[1:] or '31 36 04 16 35 32 48 49 51 52'.split()
while todo:
 for sid in todo[:]:
  where=E/('optics' if folder(sid,False).parent==E else 'charts')
  if any(not (where/(sid+n+'.json')).exists() for n in (['2','3','32','33'] if sid=='04' else ['2','3'])):continue
  solve(sid);todo.remove(sid)
 if todo:time.sleep(4)
