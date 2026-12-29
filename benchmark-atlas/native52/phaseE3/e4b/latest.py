"""Additional prospective geometric limits, on top of the locked E4b generator."""
import generate
from holdout import *
original=generate.envelope
def envelope(s,b):
 why=original(s,b)
 if s==29:

  for n in (2,3):
   z=[-2.5*t+160*v for t,v,h in b['N3D1P0']['a'][:n]]
   phase=13+sum(z)/n-.5*(z[0]-z[1])
   if abs(phase-round(phase))<.25:return 'arm_drive_boundary'
 if s==43 and min(b['N3D1P0']['frames'][0])<-.42:return 'waterline_contrast'
 if why:return why
 w=b['N3D1P0'];x=w['frames'][0];end=w['frames'][-1]
 # Keep the outer forklift within the screened part of the lane.
 if s==7 and end[2]<.045:return 'outer_lane'
 # The upstream box must have progressed into the bridge shadow.
 if s==17 and end[0]<.26:return 'upstream_span'
 # Never put the rear spray arm in the backward-facing sector.
 if s==29 and min(x[:2])<-.30:return 'rear_spray_sector'
generate.envelope=envelope
if __name__=='__main__':
 for sid in sys.argv[2:]:
  generate.build6(sid,int(sys.argv[1]))
  d=read(H/'base'/sid/'worlds.json')
  for old in [V/'armtest',V/'additional',V/'followup',V/'test',V.parent/'e4/test',V.parent/'r6/test',V.parent/'r5/test',V.parent/'r4/test',V.parent/'sites/holdout',V/'pilot']:
   filename=old/'base'/sid/'worlds.json'
   if not filename.exists():continue
   for g,l in read(filename).items():
    assert all(z['a']!=w['a'] and z.get('seed')!=w['seed'] for z in l for w in d[g])
