from pathlib import Path
import sys,os,tempfile,shutil
from policy import c,root,batch
import inspect
src=inspect.getsource(c.run).replace('assert len(result)==36','assert len(result)==len(batch)>0')
exec(src,c.__dict__)
with tempfile.TemporaryDirectory(dir=root) as d:
 path=Path(d)
 for k in c.names:shutil.copyfile(k,path/k)
 for k in ['aux','banks']:(path/k).symlink_to(root/'phaseC'/k)
 shutil.copyfile(root/'phaseD/adapt.py',path/'adapt.py');c.names=c.names+['adapt.py']
 v=path/'vision.py';z=v.read_text().replace('    pick=decide(s,a,p)','    from adapt import recover\n    a,p=recover(s,n,frames,obs,a,p,clock,carousel)\n    pick=decide(s,a,p)')
 z=z.replace('    if s==27:lo,hi','    if s in (7,12,41,42,43):lo,hi=.032,.18\n    if s==27:lo,hi').replace('np.linspace(lo,hi,55)','np.linspace(lo,hi,141)').replace('np.arange(5.9,20.01,.04)','np.arange(2,30.01,.04)')
 z=z.replace('    pick=decide(s,a,p)',"""    if s==48:
        from adapt import coaster
        a,p,pick=coaster(obs,clock,n,run,plans)
    else:pick=decide(s,a,p)""").replace('np.linspace(5,12,351)','np.linspace(2,14,601)')
 z=z.replace('    if s==48:\n        from adapt import coaster','    if s==47:\n        from adapt import pendulum\n        pendulum(obs,clock(s,p),a)\n    if s==48:\n        from adapt import coaster')
 z=z.replace('if s in (8,10,13,33','if s in (6,8,10,13,33')
 v.write_text(z)
 v=path/'special.py';v.write_text(v.read_text().replace('    t=clock[mask]','    if s in (12,42,43):low,high=.032,.18\n    t=clock[mask]'))
 os.chdir(path);orig=c.manifest['jobs']
 ids=list(map(int,sys.argv[1:])) or [7,11,12,25,31,32,34,41,42,43,44,47,48]
 for s in ids:
  sid=f'{s:02}';c.manifest['jobs']=batch(sid)
  c.run([s],root/'phaseD/extended');c.manifest['jobs']=orig
  c.run([s],root/'phaseD/regression')
