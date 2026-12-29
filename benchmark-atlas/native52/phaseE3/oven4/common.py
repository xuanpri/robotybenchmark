import sys,os,json,random,math,hashlib
from pathlib import Path
V=Path(__file__).resolve().parent
R=V.parents[1]
os.chdir(R)
sys.path[:0]=[str(V),str(R/'phaseE1'),str(R/'phaseE2'),str(R/'phaseC')]
from evidence import *
from pixels import rows,save,root
from oven import sample,height
from engine import run as original,plans,LIMIT
from audit import pair,common,best
def select(ids):
 assert not ids or ids==['01']
 return ['01']
def enum(a,p,feedback=True):
 out=[];logs=[]
 for t in range(6,LIMIT.get(1,16)+1):
  for i,plan in enumerate(plans(1,len(a)),1):
   log=original(1,a,p,t,plan,lambda time:sample(a,p,time,feedback),True)
   if log:out.append([t,i]);logs.append(log)
 return out,logs
