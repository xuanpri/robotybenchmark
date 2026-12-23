"""Export rigid transforms from the existing upstream-backed simulations."""
import sys,json
from pathlib import Path
root=Path(__file__).resolve().parent
kind=sys.argv[1]
sys.path.insert(0,str(root.parent/kind))
import generate as sim
out=[]
if kind=='control-suite':
    m=sim.model('pendulum')
    for q,v in [(1.1,0),(.8,.45),(1.42,-.4)]:
        d=sim.mj.MjData(m)
        d.qpos[0]=q
        d.qvel[0]=v
        track=[]
        for i in range(201):
            sim.mj.mj_forward(m,d)
            track.append(d.geom('mass').xpos.tolist())
            sim.mj.mj_step(m,d)
        out.append(track)
else:
    p=sim.p
    p.connect(p.DIRECT)
    for speed,spin in [(.86,5),(-1.02,-4),(1.17,3)]:
        env,target=sim.setup('stack_block_pyramid')
        p.resetBaseVelocity(target,[speed,0,0],[0,spin,0])
        track=[]
        for i in range(121):
            track.append([p.getBasePositionAndOrientation(obj) for obj in env.obj_ids['rigid']])
            p.stepSimulation()
        out.append(track)
    p.disconnect()
(root/(kind+'.json')).write_text(json.dumps(out,separators=(',',':')))
