"""Extract passive, deterministic prediction tasks from Control Suite MJCF."""
import os
os.environ.setdefault('MUJOCO_GL','egl')
import json, sys
from pathlib import Path
import mujoco as mj
import numpy as np
from PIL import Image

HERE=Path(__file__).resolve().parent
SRC=HERE.parent/'upstream/dm_control/dm_control/suite'
# title, observable geom, initial joint offsets / speeds, camera centre, range, time
CASES={
 'pendulum':('单摆回转','mass',[1.1],[0],[0,0,.57],1.55,2.0),
 'acrobot':('双连杆摆动','lower_arm',[1.1,-.6],[.3,1],[0,0,1.98],5.6,2.4),
 'ball_in_cup':('绳球回摆','ball',[0,0,.25,.16],[0,0,0,0],[0,0,.41],.93,1.4),
 'cartpole':('滑车倒立摆','pole_1',[0,.15],[.18,0],[.14,0,1],3.15,1.8),
 'reacher':('平面机械臂','finger',[0,.32],[7,1],[0,.07,.03],.61,1.2),
 'hopper':('单腿落地','torso',[0,.28,.13],[.6,1.4,0],[.4,0,.9],2.45,1.4),
 'walker':('双足失衡','torso',[.05,0,.13],[0,.45,.55],[.6,0,.88],2.9,1.6),
 'cheetah':('机械猎豹腾跃','head',[0,.14,0],[1.4,2.6,1.8],[.75,0,.76],2.8,1.4),
 'humanoid':('人形侧倾','head',[],[.2,1,0,1.1,0,0],[.2,.3,.94],3.1,1.6),
 'fish':('水下滑行','torso',[],[.10,.34,0,0,0,2.1],[0,.12,.1],.56,1.6),
}

def model(name,extra=''):
    xml=(SRC/(name+'.xml')).read_text()
    assets={'common/'+f.name:f.read_bytes() for f in (SRC/'common').glob('*.xml')}
    return mj.MjModel.from_xml_string(xml.replace('</worldbody>',extra+'</worldbody>'),assets)

def trajectory(name,m):
    title,geom,q,v,center,dist,duration=CASES[name]
    d=mj.MjData(m)
    d.qpos[:len(q)]+=q
    d.qvel[:len(v)]=v
    for i in range(61):
        end=round(i*duration/60/m.opt.timestep)
        if end>round(d.time/m.opt.timestep):
            mj.mj_step(m,d,nstep=end-round(d.time/m.opt.timestep))
        mj.mj_forward(m,d)
        yield i,d

# Signed comparisons use world units; questions avoid viewpoint-dependent left/right.
QUESTIONS={
 'pendulum':('摆球中心比固定轴高吗？',2,.6),
 'acrobot':('第二根连杆的中点高于顶端固定轴吗？',2,2),
 'ball_in_cup':('绳球中心距地面超过 25 厘米吗？',2,.25),
 'cartpole':('长杆中点是否已经低于滑轨？',2,1),
 'reacher':('机械臂末端是否越过基座前方 20 厘米线？',1,.2),
 'hopper':('上段躯干中心距地面超过 80 厘米吗？',2,.8),
 'walker':('双足机器人躯干中心是否已降到 50 厘米以下？',2,.5),
 'cheetah':('猎豹头部中心距离地面还有 30 厘米以上吗？',2,.3),
 'humanoid':('人形机器人的头部中心仍高于 60 厘米吗？',2,.6),
 'fish':('鱼身中心是否越过初始原点前方 8 厘米线？',1,.08),
}
CUT=33
def vec(v):
    return ' '.join(map(str,v))

# Geometry and camera motion are chosen independently of the renderer.
STYLES={
 'pendulum':('圆柱','绕柱弧行'), 'acrobot':('双层护栏','抬高俯视'),
 'ball_in_cup':('设备柜','侧探返回'), 'cartpole':('桥墩','斜向推进'),
 'reacher':('设备柜','降低视点'), 'hopper':('设备柜','绕柱弧行'),
 'walker':('桥墩','侧探返回'), 'cheetah':('圆柱','斜向推进'),
 'humanoid':('设备柜','抬高俯视'), 'fish':('圆柱','降低视点')}
def route(name,i,sign):
    u=np.clip((abs(i-31)-6)/21,0,1)
    u=u*u*(3-2*u)
    side=sign*(1 if i<31 else -1)*u
    mode=STYLES[name][1]
    if mode=='绕柱弧行':return [np.sin(side*.95),-np.cos(side*.95),.24]
    if mode=='抬高俯视':return [.76*side,-1,.24+.61*u]
    if mode=='降低视点':return [.89*side,-1,.24+.22*u]
    if mode=='侧探返回':return [.93*u*sign,-1+.33*u,.24+.12*u]
    return [.9*side,-1-.43*side,.24+.2*u]

def add_cover(name,center,r,point):
    # Static MJCF geometry outside the motion path. No contact or inertia changes.
    eye=center+np.array([0,-1,.24])*r
    p=eye+.51*(point-eye)
    w=.125*r
    top=max(p[2]+.16*r,.38*r)
    xml=[]
    def panel(label,x,y,z,sx,sy,sz,color):
        xml.append(f'<geom type="box" name="{label}" pos="{vec([x,y,z])}" size="{vec([sx,sy,sz])}" rgba="{color} 1" contype="0" conaffinity="0"/>')
    x,y=p[:2]
    style=STYLES[name][0]
    if style=='圆柱':
        for j,(z,h,rad,color) in enumerate([(top/2,top/2,.131,'.18 .34 .42'),
                (.023*r,.023*r,.15,'.32 .45 .51'),(top,.016*r,.145,'.94 .53 .13')]):
            xml.append(f'<geom type="cylinder" name="cover{j}" pos="{vec([x,y,z])}" size="{rad*r} {h}" rgba="{color} 1" contype="0" conaffinity="0"/>')
    elif style=='双层护栏':
        for j in [-1,1]:
            panel('post'+str(j),x+j*.31*r,y,top/2,.015*r,.023*r,top/2,'.14 .23 .29')
        panel('beam',x,y,p[2],.35*r,.02*r,.111*r,'.58 .24 .11')
        panel('rail',x,y,top,.35*r,.02*r,.014*r,'.95 .58 .15')
    elif style=='桥墩':
        panel('pier',x,y,top/2,w,.061*r,top/2,'.28 .35 .44')
        panel('cap',x,y,top,.22*r,.081*r,.024*r,'.55 .63 .68')
        panel('baseplate',x,y,.025*r,.18*r,.075*r,.025*r,'.14 .20 .25')
    else:
        panel('cabinet',x,y,top/2,w,.044*r,top/2,'.095 .19 .24')
        for j in range(3):
            panel('drawer'+str(j),x,y-.047*r,top*(j+.5)/3,w*.94,.005*r,top*.15,'.21 .38 .41')
            panel('handle'+str(j),x,y-.06*r,top*(j+.72)/3,w*.32,.006*r,.005*r,'.92 .66 .24')
    return model(name,''.join(xml))

def camera(renderer,m,d,eye,focus):
    renderer.update_scene(d)
    forward=focus-eye
    forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0,0,1])
    right/=np.linalg.norm(right)
    up=np.cross(right,forward)
    for cam in renderer.scene.camera:
        cam.pos[:]=eye
        cam.forward[:]=forward
        cam.up[:]=up

def pixels(renderer,gid):
    renderer.enable_segmentation_rendering()
    ids=renderer.render()
    renderer.disable_segmentation_rendering()
    return int(np.count_nonzero((ids[:,:,0]==gid)&(ids[:,:,1]==mj.mjtObj.mjOBJ_GEOM)))

def render(name,probe=False):
    title,geom,_,_,center,r,duration=CASES[name]
    center=np.array(center,dtype=float)
    raw=model(name)
    original=[d.geom(geom).xpos.copy() for i,d in trajectory(name,raw)]
    point=original[CUT]
    m=add_cover(name,center,r,point)
    m.vis.quality.shadowsize=512
    m.vis.quality.offsamples=2
    m.vis.global_.fovy=51
    folder=HERE/'media'/name
    folder.mkdir(parents=True,exist_ok=True)
    gid=m.geom(geom).id
    added=set(m.geom(j).name for j in range(m.ngeom))-set(raw.geom(j).name for j in range(raw.ngeom))
    m.mat_reflectance[:]=0
    sign=1 if name=='reacher' or point[0]<center[0] else -1
    checks={}
    frames=[]
    unblocked={}
    with mj.Renderer(m,height=324,width=576) as renderer:
        for i,d in trajectory(name,m):
            pos=d.geom(geom).xpos.copy()
            assert np.allclose(pos,original[i],atol=1e-8)
            if probe and i not in (0,30,CUT,60): continue
            eye=center+r*np.array(route(name,i,sign))
            overview=center+r*np.array([.12,-.40,.62])
            pair=[]
            counts=[]
            for j,cam in enumerate((eye,overview)):
                camera(renderer,m,d,cam,center)
                if i in (0,30,CUT,60):
                    counts.append(pixels(renderer,gid))
                pair.append(renderer.render())
                if j==0 and i in (30,CUT):
                    # Same camera, same physics, remove only the screen from the render list.
                    for obj in renderer.scene.geoms[:renderer.scene.ngeom]:
                        if obj.objtype==mj.mjtObj.mjOBJ_GEOM and m.geom(obj.objid).name in added:
                            obj.pos[2]-=100*r
                    unblocked[i]=pixels(renderer,gid)
                    assert unblocked[i]>0, (name,i,'target outside view')
            if counts: checks[i]=counts
            frames.append(dict(t=round(d.time,5),xyz=pos.tolist(),eye=eye.tolist()))
            if probe:
                Image.fromarray(np.hstack(pair)).save(f'/tmp/{name}{i}.jpg')
            else:
                Image.fromarray(np.hstack(pair)).save(folder/f'{i}.webp',quality=86,method=2)
    print(name,checks,flush=True)
    if probe:return
    assert checks[0][0] and checks[60][0] and all(checks[k][0]==0 and checks[k][1]>0 for k in (30,CUT))
    assert np.linalg.norm(original[30]-point)>1e-5
    question,axis,threshold=QUESTIONS[name]
    answer=point[axis]<threshold if name in ('walker','cartpole') else point[axis]>threshold
    result=dict(id=name,title=title,style=" · ".join(STYLES[name]),question=question,answer=bool(answer),axis=axis,
                value=round(100*point[axis],2),cut=CUT,checks=checks,unblocked=unblocked,frames=frames)
    (folder/'report.json').write_text(json.dumps(result,ensure_ascii=False))
    return result

if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    with ProcessPoolExecutor(max_workers=4) as pool:
        data=list(pool.map(partial(render,probe='--probe' in sys.argv),CASES))
    if '--probe' not in sys.argv:
        (HERE/'data.js').write_text('const episodes='+json.dumps(data,ensure_ascii=False)+';')
