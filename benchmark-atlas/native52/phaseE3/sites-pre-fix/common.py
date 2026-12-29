import sys,os,json,math,random
from pathlib import Path
V=Path(__file__).resolve().parent;R=V.parents[1];Z=R/'phaseE2/r1'
os.chdir(R)
sys.path[:0]=[str(V),str(Z),str(R/'phaseE1'),str(R/'phaseE2')]
from evidence import *
from pixels import rows,save,root
sites=['%02d'%s for s in range(2,53)]
def select(ids):
 assert set(ids)<=set(sites)
 return ids or sites
def src(pool,sid):
 d=Z/pool/sid
 return read(d/'worlds.json') if d.exists() else read(('worlds/' if pool=='base' else 'phaseD/worlds/')+sid+'.json')
def frames(pool,u,eye):
 sid,g,i=u.split('-')
 f=Z/pool/sid/eye/g/i
 return f if f.exists() else root(pool,u,eye)
