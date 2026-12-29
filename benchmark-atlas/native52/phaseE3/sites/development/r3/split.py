from pathlib import Path
s=Path('hunts.py').read_text().replace('for it in range(25):','for it in range(15):')
s=s.replace('score=(vals==0).sum(1)+((vals[:,p]&vals[:,q])!=0).sum(1)','''nobj=int(os.environ['N'])
  use=ns==nobj;k0=(nobj-2)*18
  score=(vals[:,use]==0).sum(1)+(((vals[:,p]&vals[:,q])!=0)&use[p]).sum(1)''').replace('phase[:,:,j]]).sum','phase[:,:,j]])[:,use].sum').replace('for k in (0,9):score+=','for k in ():score+=').replace('for k in (0,9,18,27):','for k in [k0,k0+9]:').replace('print(sid,best','print(sid,nobj,best')
Path('split_hunt.py').write_text(s)
