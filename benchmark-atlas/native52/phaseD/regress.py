from audit import *
def refined(sid):
 return os.getenv('PHASE_D_PROFILE')=='fixed' and sid in '03 09 12 14 18 29 32 35 40 44 45 48 50 52'.split()
def regression(sid):
 path=D/'regression'/(sid+'.json')
 if refined(sid):path=D/'refine/base'/(sid+'.json')
 if not path.exists():return None
 pred=read(path)['results'];assert len(pred)==36
 return sum((pred[j['id']]['start'],pred[j['id']]['pick']) in proj(j,early=True) for j in read('jobs.json')['jobs'] if j['scene']==sid)
if __name__=='__main__':
 for f in sorted((D/'regression').glob('*.json')):print(f.stem,regression(f.stem))
