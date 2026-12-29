from common import *
import subprocess,concurrent.futures
def validate(s):
 r=subprocess.run([sys.executable,str(V/'regions.py'),s],capture_output=True,text=True)
 print(s,r.returncode,r.stdout,r.stderr[-150:],flush=True)
 assert not r.returncode
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:list(ex.map(validate,select(sys.argv[1:])))
