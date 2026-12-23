"""Run deterministic post-release probes in upstream Ravens scenes."""
import os, sys, types, json, random
from pathlib import Path
from importlib import import_module
import numpy as np
import pybullet as p
from PIL import Image
from scipy.spatial.transform import Rotation

ROOT=Path(__file__).resolve().parent
SRC=ROOT.parent/'upstream/ravens/ravens'
ASSETS=SRC/'environments/assets'
# Skip only the top-level agent and TensorFlow training imports.
for pkg in ['ravens','ravens.environments','ravens.tasks','ravens.utils']:
    mod=types.ModuleType(pkg)
    mod.__path__=[str(SRC.joinpath(*pkg.split('.')[1:]))]
    sys.modules[pkg]=mod
from ravens.environments.environment import Environment

ID=(0,0,0,1)
ROT=p.getQuaternionFromEuler([0,0,np.pi/2])
CASES={
 'stack_block_pyramid':('StackBlockPyramid','金字塔滑落'),
 'towers_of_hanoi':('TowersOfHanoi','圆盘落杆'),
 'place_red_in_green':('PlaceRedInGreen','红块入碗'),
 'block_insertion':('BlockInsertion','L 形嵌合'),
 'manipulating_rope':('ManipulatingRope','软绳摆落'),
 'align_box_corner':('AlignBoxCorner','纸箱翻转'),
}
def pose(x,y,z,q=ID):return ((x,y,z),q)
def move(obj,position,vel=(0,0,0),spin=(0,0,0),q=ID):
    p.resetBasePositionAndOrientation(obj,position,q)
    p.resetBaseVelocity(obj,vel,spin)

def setup(name):
    np.random.seed(0); random.seed(0)
    p.resetSimulation();p.setGravity(0,0,-9.8);p.setTimeStep(1/240)
    env=Environment.__new__(Environment)
    env.assets_root=str(ASSETS);env.obj_ids={'fixed':[],'rigid':[],'deformable':[]}
    p.loadURDF(str(ASSETS/'plane/plane.urdf'),[0,0,-.001])
    p.loadURDF(str(ASSETS/'ur5/workspace.urdf'),[.5,0,0])
    cls=getattr(import_module('ravens.tasks.'+name),CASES[name][0])
    task=cls();task.set_assets_root(str(ASSETS))
    placements={
     'stack_block_pyramid':[pose(.5,0,.0025,ROT)],
     'towers_of_hanoi':[pose(.5,0,.005,ROT)],
     'place_red_in_green':[pose(.5,0,0),pose(.5,0,.23)],
     'block_insertion':[pose(.5,0,.24),pose(.5,0,.02)],
     'manipulating_rope':[pose(.5,0,.001),pose(.49,.02,.04)],
     'align_box_corner':[pose(.5,0,0),pose(.5,0,.24)]
    }
    positions=iter(placements[name]+[pose(.29+.14*(i%4),.16+.14*(i//4),.025) for i in range(12)])
    task.get_random_pose=lambda env,size: next(positions)
    task.reset(env)
    objs=env.obj_ids['rigid']
    target=objs[0]
    if name=='stack_block_pyramid':
        for obj,(x,z) in zip(objs,[(.45,.026),(.5,.026),(.55,.026),(.475,.067),(.525,.067),(.5,.108)]):
            move(obj,[x,0,z])
        for _ in range(60):p.stepSimulation()
        target=objs[-1]
        p.resetBaseVelocity(target,[.86,0,0],[0,5,0])
    elif name=='towers_of_hanoi':
        move(target,[.5,0,.29],q=ROT)
    elif name=='place_red_in_green':
        move(target,[.47,0,.22],[.15,0,0],[0,2,0])
    elif name=='block_insertion':
        move(target,[.5,0,.24],spin=[0,0,1.9])
    elif name=='align_box_corner':
        move(target,[.5,0,.275],spin=[0,8,2])
    elif name=='manipulating_rope':
        for j,obj in enumerate(objs):move(obj,[.5,0,.035+.014142*j],[.02*j,0,0])
        target=objs[-1]
    return env,target

def camera(env,eye,focus):
    eye=np.asarray(eye)
    front=focus-eye
    front/=np.linalg.norm(front)
    right=np.cross(front,[0,0,1]);right/=np.linalg.norm(right)
    quat=Rotation.from_matrix(np.column_stack([right,np.cross(front,right),front])).as_quat()
    cfg=dict(rotation=quat,position=eye,image_size=(324,576),intrinsics=[344],zrange=(.01,5.),noise=False)
    rgb,_,ids=env.render_camera(cfg)
    return rgb,ids

def pos(obj):return np.asarray(p.getBasePositionAndOrientation(obj)[0])

STYLES=['交错箱垛 · 弧线绕行','圆筒 · 高位俯身','矮货架 · 侧探返回',
        '工装立柱 · 斜向推进','线轴 · 反向绕行','双层货箱 · 升降观察']

def foreground(n):
    # Fixed PyBullet geometry: no alterations to the benchmark's moving bodies.
    covers=[]
    def part(x,z,w,h,color,depth=.08,cylinder=False):
        kind=p.GEOM_CYLINDER if cylinder else p.GEOM_BOX
        dims=dict(radius=w/2,length=h) if cylinder else dict(halfExtents=[w/2,depth/2,h/2])
        vis=p.createVisualShape(kind,rgbaColor=[*color,1],**dims)
        if cylinder:dims['height']=dims.pop('length')
        col=p.createCollisionShape(kind,**dims)
        covers.append(p.createMultiBody(0,col,vis,[x,-.23,z]))
    wood=[.76,.51,.28];navy=[.18,.30,.39];teal=[.14,.52,.51];gold=[.97,.64,.20]
    if n==0:
        for j in range(3):part(.52+.022*(j%2),.041+j*.082,.17,.082,wood if j!=1 else navy)
    elif n==1:
        part(.51,.122,.165,.244,teal,cylinder=True)
        for z in [.015,.235]:part(.51,z,.177,.018,navy,cylinder=True)
    elif n==2:
        for x in [.36,.66]:part(x,.11,.018,.22,navy)
        part(.51,.13,.32,.122,wood)
        part(.51,.20,.36,.02,teal)
    elif n==3:
        part(.52,.125,.16,.25,navy)
        for z in [.019,.242]:part(.52,z,.21,.025,gold,.11)
    elif n==4:
        for z in [.018,.257]:part(.54,z,.199,.03,navy,cylinder=True)
        part(.54,.137,.153,.21,gold,cylinder=True)
    else:
        part(.51,.068,.21,.136,teal)
        part(.51,.20,.192,.128,wood)
    return covers

def route(n,i):
    f=np.clip((abs(i-25)-5)/17,0,1)
    u=f*f*(3-2*f)
    s=u*(1 if i>25 else -1)
    a=1.1*s
    return [[.53+.56*np.sin(a),-.57*np.cos(a),.265],
            [.53+.33*s,-.57,.265+.55*u],
            [.53-.51*u,-.57+.18*u,.265+.16*u],
            [.53+.52*s,-.57+.19*s,.265+.08*s],
            [.53-.61*np.sin(a),-.57*np.cos(a),.265+.11*u],
            [.53+.26*s,-.57-.09*u,.265+.64*u]][n]

def score(name,target,env):
    xyz,quat=p.getBasePositionAndOrientation(target)
    if name=='stack_block_pyramid':
        return xyz[0]>.54, f'红块中心相对起点横移 {(xyz[0]-.5)*100:.1f} 厘米。'
    if name=='towers_of_hanoi':
        return xyz[2]<.060, f'圆盘中心高 {xyz[2]*100:.1f} 厘米，中杆顶端高 6 厘米。'
    if name=='place_red_in_green':
        hit=bool(p.getContactPoints(target,env.obj_ids['fixed'][0]))
        return hit,'红块与绿碗有接触。' if hit else '红块与绿碗没有接触。'
    if name=='block_insertion':
        return xyz[2]<.03,f'L 形块中心高 {xyz[2]*100:.1f} 厘米。'
    if name=='manipulating_rope':
        return xyz[0]>.57,f'绳端横向位移 {(xyz[0]-.5)*100:.1f} 厘米。'
    angle=np.degrees(np.arccos(np.clip(Rotation.from_quat(quat).as_matrix()[2,2],-1,1)))
    return angle>90,f'初始顶面法线与竖直向上的夹角为 {angle:.1f}°。'

Q=['红块中心沿滑动方向移过一个积木边长了吗？','最小盘的中心是否已经低于中杆顶端？',
   '红块此刻与绿碗有接触吗？','L 形块中心是否已低于台面上方 3 厘米？',
   '初始最高的白色绳端横向移动超过 7 厘米了吗？','纸箱初始朝上的面此刻是否已朝下？']
def render(name,probe=False):
    p.connect(p.DIRECT)
    env,target=setup(name)
    n=list(CASES).index(name)
    covers=foreground(n)
    homes=[pos(b).copy() for b in covers]
    folder=ROOT/'media'/name
    folder.mkdir(exist_ok=True,parents=True)
    frames=[];checks={};cut=24
    for i in range(61):
        if i:
            p.stepSimulation();p.stepSimulation()
        if probe and i not in (0,21,24,60):continue
        if i==cut: answer,detail=score(name,target,env)
        eye=route(n,i)
        aim=np.array([.51,0.,.118])
        fp,mask=camera(env,eye,aim)
        wide,other=camera(env,[.49,-.155,.63],aim)
        if i in (0,21,24,60):
            count=[int((ids==target).sum()) for ids in [mask,other]]
            if i in (21,24):
                for b in covers:move(b,[0,0,-3])
                count.append(int((camera(env,eye,aim)[1]==target).sum()))
                for j,b in enumerate(covers):move(b,homes[j])
            checks[i]=count
        frames.append(dict(t=round(i/120,4),xyz=pos(target).tolist(),eye=eye))
        img=Image.fromarray(np.hstack((fp,wide)))
        if probe:img.save('/tmp/rav'+str(list(CASES).index(name))+'_'+str(i)+'.jpg')
        else:img.save(folder/f'{i}.webp',quality=89,method=2)
    p.disconnect()
    print(name,checks,answer,detail,flush=True)
    if probe:return
    assert checks[0][0] and checks[60][0]
    assert all(checks[i][0]==0 and min(checks[i][1:])>0 for i in (21,24))
    assert np.linalg.norm(np.subtract(frames[21]['xyz'],frames[24]['xyz']))>.0001
    return dict(id=name,style=STYLES[n],title=CASES[name][1],question=Q[list(CASES).index(name)],
                answer=bool(answer),detail=detail,cut=cut,checks=checks,frames=frames)

if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    probe='--probe' in sys.argv
    with ProcessPoolExecutor(max_workers=4) as pool:
        data=list(pool.map(partial(render,probe=probe),CASES))
    if not probe:(ROOT/'data.js').write_text('const episodes='+json.dumps(data,ensure_ascii=False)+';')
