"""Native MiniWorld cameras, original room geometry, deterministic motion probes."""
from pathlib import Path
from importlib import import_module
import sys,json,math
from unittest.mock import patch
import numpy as np
from PIL import Image
from miniworld.entity import MeshEnt,Box,Ball
from miniworld.math import intersect_circle_segs
ROOT=Path(__file__).resolve().parent
# Domain, title, viewing condition, question, explanatory prompt
CASES=[
 ('fourrooms','FourRooms','四室穿门','门洞侧墙 · 侧步返回','红箱是否已经走完向北的路程并折返？','红箱在对面房间沿直线往返，靠近端墙时掉头。'),
 ('threerooms','ThreeRooms','双门走廊','房间隔墙 · 沿墙行走','绿球中心离对侧墙壁是否已不足 2.5 米？','绿球沿左侧房间的纵深向前移动，逐渐减速。'),
 ('tmaze','TMaze','丁字转角','走廊转角 · 前进探视','红箱是否已经掉头返回路口？','红箱沿支路匀速移动，到末端后原路返回。'),
 ('ymaze','YMaze','分岔巡游','斜向墙壁 · 转身跟随','红箱是否已到支路尽头并开始折返？','红箱从三岔口出发，沿斜向支路行进。单程按 7.6 米计算。'),
 ('maze','MazeS2','迷宫内弯','砖墙内角 · 绕弯追踪','红箱是否已经进入右上方的房间？','俯视地图中，红箱从左下方向右移动，再转入右上方房间。'),
 ('oneroom','OneRoom','办公桌旁','办公家具 · 低机位侧探','蓝球是否已经越过桌子中线？','蓝球在办公桌后从左向右匀速滚动。')]
CUT=33
def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
def vec(x,z):return np.array([x,0.,z])
def motion(n,t):
    # State depends on elapsed simulation time only, never on camera visibility.
    if n==0:
        d=.8*t
        return vec(3.3,4-min(d,4.8-d)),d>2.4
    if n==1:
        d=1.15*t-.085*t*t
        return vec(-4,-1.45-d),5.55-d<2.5
    if n==2:
        d=2.05*t
        return vec(9.65,min(d,13.6-d)),d>6.8
    if n==3:
        d=min(2.25*t,15.2-2.25*t)
        return vec(.5*d,-math.sqrt(.75)*d),2.25*t>7.6
    if n==4:
        d=min(1.49*t,6.0)
        return vec(min(4.8,2.05+d),4.65-max(0,d-2.75)),d>4.4
    return vec(3.35+.52*t,6.7),t*.52>1.65

def observer(n,t):
    out=smooth((t-.65)/1.75)-smooth((t-3.65)/1.95)
    advance=smooth((t-3.5)/2.4)
    if n==0:return vec(-3.3+.45*out,4-2.1*out),vec(2.6,4.2+.7*out)
    if n==1:return vec(-4+3.1*out,2.8-.93*out),vec(-4,-2.2)
    if n==2:return vec(3.1+6.55*advance,-1.15*advance),vec(9.9,1.6+3.2*advance)
    if n==3:return vec(-5.3+.65*advance,.16*out),vec(1,-.5-3*out)
    if n==4:return vec(1.45+3.3*smooth((t-4.65)/1.3),1.3+3.35*smooth((t-3.4)/1.2)),vec(2.35+2.45*smooth(t/2.5),4.65-2.4*smooth(t/3.4)-.85*advance)
    return vec(5-3.1*(1-out)*(1 if t<3 else -1),2.25+.55*out),vec(5,6.7)

def prop(e,name,x,z,h,yaw=0):
    o=MeshEnt(name,h,static=False);o.pos=vec(x,z);o.dir=yaw
    e.entities.append(o)
    return o

def render(n,probe=False):
    module,cls,title,style,question,hint=CASES[n]
    env=getattr(import_module('miniworld.envs.'+module),cls)(obs_width=576,obs_height=324)
    # Retain all benchmark walls, portals and room sizes, select stock materials.
    add=env.add_room
    def room(**kwargs):
        floor,wall=[('wood_planks','stucco'),('marble','drywall'),('concrete_tiles','brick_wall'),
                    ('wood','cinder_blocks'),('concrete','brick_wall'),('wood_planks','drywall')][n]
        return add(**dict(kwargs,floor_tex=floor,wall_tex=wall,ceil_tex='ceiling_tiles'))
    env.add_room=room
    env.reset(seed=7)
    env.sky_color=[.08,.13,.18]
    a=env.agent
    obj=env.box
    if n==1:
        obj=next(e for e in env.entities if isinstance(e,Ball))
        for e in env.entities:
            if e not in (a,obj) and not e.is_static: e.pos[0]=abs(e.pos[0])+0.1
    if n==5:
        obj=Ball('blue',size=.45);env.entities.append(obj)
        env.box.pos=vec(8,8)
        prop(env,'office_desk',5,5,1.5)
        prop(env,'office_chair',5,4.15,1.35,math.pi)
        prop(env,'office_chair',7,6,1.3,-1)
    elif n==0:
        prop(env,'office_chair',-1.85,5.83,1.4,1)
        prop(env,'office_desk',-2,6.4,1.5)
    elif n==1:
        prop(env,'office_desk',-5.95,1.45,1.5)
        prop(env,'office_chair',-5.8,2.35,1.32)
    elif n in (2,3):
        prop(env,'barrel',6.75 if n==2 else -2.6,-1.4 if n==2 else 1.4,1.15)
    frames=[];checks={};out=ROOT/'media'/module
    out.mkdir(parents=True,exist_ok=True)
    for i in range(61):
        t=i/10
        obj.pos,label=motion(n,t)
        if i==CUT:
            answer=label
            detail=[
                '红箱在第 3 秒掉头，此刻正向门口中线返回。',
                f'球心距对侧墙壁 {7+obj.pos[2]:.2f} 米。',
                f'红箱已走 {t*2.05:.2f} 米，尚未到达 6.8 米折返点。',
                f'红箱沿支路前进 {2.25*t:.2f} 米，尚未到折返点。',
                '红箱中心已经穿过右侧房间入口。',
                f'球心向右越过桌子中线 {(obj.pos[0]-5)*100:.1f} 厘米。'][n]
        obj.dir=t*1.6 if isinstance(obj,Ball) else 0
        a.pos,aim=observer(n,t)
        delta=aim-a.pos
        a.dir=math.atan2(-delta[2],delta[0])
        a.cam_height=.98 if n==5 else 1.47
        a.cam_pitch=-10 if n!=4 else -18
        for ent in (a,obj):
            if intersect_circle_segs(ent.pos,ent.radius,env.wall_segs):
                raise ValueError((module,i,type(ent).__name__,ent.pos))
        assert np.linalg.norm(a.pos-obj.pos)>a.radius+obj.radius,(module,i,'collision')
        if probe and i not in (0,30,33,60):continue
        fp=env.render_obs().copy();wide=env.render_top_view().copy()
        if i in (0,30,33,60):
            with patch.object(obj,'render',lambda:None):
                counts=[int(np.any(x!=fn(),axis=2).sum()) for x,fn in [(fp,env.render_obs),(wide,env.render_top_view)]]
            # Render only the target at the same perspective, without the static level.
            def isolated(fb,render_agent):
                obj.render()
                return fb.resolve()
            with patch.object(env,'_render_world',isolated):
                visible=env.render_obs().copy()
                with patch.object(obj,'render',lambda:None):
                    counts.append(int(np.any(visible!=env.render_obs(),axis=2).sum()))
            if i in (30,CUT):
                # The upstream static display list keeps every original wall.
                with patch.object(env,'entities',[obj,a]):
                    bare=env.render_obs().copy()
                    with patch.object(obj,'render',lambda:None):
                        walls_only=int(np.any(bare!=env.render_obs(),axis=2).sum())
                assert (walls_only==0)==(n!=5),(module,'wall attribution',walls_only)
                counts.append(walls_only)
            checks[i]=counts
        frames.append(dict(t=t,xyz=obj.pos.tolist(),eye=a.cam_pos.tolist()))
        im=Image.fromarray(np.hstack([fp,wide]))
        if probe:im.save(f'/tmp/mw{n}_{i}.jpg')
        else:im.save(out/f'{i}.webp',quality=87,method=2)
    print(module,checks,answer,flush=True)
    if probe:return checks
    assert checks[0][0]>0 and checks[60][0]>0
    assert all(checks[i][0]==0 and min(checks[i][1:3])>0 for i in (30,33))
    assert frames[30]['xyz']!=frames[33]['xyz']
    return dict(id=module,title=title,style=style,question=question,hint=hint,
                answer=bool(answer),detail=detail,cut=CUT,checks=checks,frames=frames)

if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    probe='--probe' in sys.argv
    # Each process owns the OpenGL context and display lists for a single world.
    import multiprocessing as mp
    with ProcessPoolExecutor(max_workers=3,mp_context=mp.get_context('spawn')) as pool:
        jobs=[pool.submit(render,n,probe) for n in range(len(CASES))]
        for job in jobs:
            if job.exception():print(job.exception(),flush=True)
        data=[job.result() for job in jobs]
    if probe:
        (ROOT/'visibility.json').write_text(json.dumps(dict(zip([c[0] for c in CASES],data)),indent=2))
    if not probe:(ROOT/'data.js').write_text('const episodes='+json.dumps(data,ensure_ascii=False)+';')
