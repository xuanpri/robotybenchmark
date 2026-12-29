from pathlib import Path
import os,sys,json,gzip,hashlib,csv,math
from collections import defaultdict
import cv2,numpy as np
os.chdir(Path(__file__).resolve().parent.parent)
names='面包与割口 奶泡 咖啡液柱 锅内液面 冰品球体 包裹 叉车 货架货物 升降台 合流包裹 列车 车辆 楼层指示块 接驳平台 过路列车 浮标 货箱 渡船 闸室水面 吊环 压头套环 冲压板 热工件 机械臂 齿轮标记 果实 表针 温度指针 喷头 作物果实 座舱 木马及货物 摆锤头 碰板和弹球 漂流瓶 扫地机 水面 衣物 帘片 落料 烟源 烟层 积水 倒塌链 电量指针 骨牌支链 摆球 接车轨和小车 液柱及流量窗 碰撞球 队首货物 示踪带'.split()
assert len(names)==52
def pixels(span):
 a=np.asarray(span,dtype=np.int32).reshape(-1,2)
 if not len(a):return np.array([],np.int32)
 s=a[:,1].cumsum()
 return np.arange(s[-1])+np.repeat(a[:,0]-s+a[:,1],a[:,1])
def check(s,stage):
 id=f'{s:02}';root=Path('phaseA',stage);p=root/(id+'.gz')
 if not p.exists():return
 D=defaultdict(list)
 for x in json.loads(gzip.decompress(p.read_bytes())):D[x['g'],x['i']].append(x)
 assert len(D)==sum(map(len,json.loads(Path("phaseD","candidates",id+".json").read_text()).values()))
 rows=[]
 for (g,i),frames in D.items():
  frames.sort(key=lambda f:f['j'])
  assert len(frames)==5
  imgs=[];sha=[]
  for j in range(5):
   file=Path('frames',id,g,str(i),f'{j}.png')
   if (root/file).exists():file=root/file
   raw=file.read_bytes();sha.append(hashlib.sha256(raw).hexdigest())
   imgs.append(cv2.imdecode(np.frombuffer(raw,np.uint8),1).reshape(-1,3))
  stats=[]
  for k in range(len(frames[0]['spans'])):
   masks=[pixels(f['spans'][k]) for f in frames]
   area=list(map(len,masks));sizes=[f['sizes'][k] for f in frames]
   ratio=[round(a/max(1,b),3) for a,b in zip(area,sizes)]
   box=[];pts=[];delta=[];colors=[]
   for j,m in enumerate(masks):
    y,x=np.divmod(m,512)
    box.append([int(x.min()),int(y.min()),int(np.ptp(x))+1,int(np.ptp(y))+1] if len(m) else [0]*4)
    pts.append([round(float(x.mean()),2),round(float(y.mean()),2)] if len(m) else None)
    colors.append(np.median(imgs[j][m],axis=0).astype(int).tolist() if len(m) else [])
    if j:
     u=np.union1d(m,masks[j-1])
     delta.append(int((cv2.absdiff(imgs[j][u],imgs[j-1][u]).max(axis=1)>10).sum()) if len(u) else 0)
   dist=round(sum(math.dist(a,b) for a,b in zip(pts,pts[1:]) if a and b),2)
   marks=[]
   if min(area)<12:marks.append('不足12')
   if min(area)<256:marks.append('小目标')
   if min(min(b[2:]) for b in box)<12:marks.append('窄')
   if min(ratio)<.7:marks.append('遮挡')
   if any(x==0 or y==0 or x+w==512 or y+h==320 for x,y,w,h in box if w):marks.append('边界')
   if not (s in [34,48] and k<int(g[1])) and sum(v>=64 for v in delta)<2:marks.append('变化弱')
   if s in [6,7,8,10,11,12,14,15,17,18,31,32,35,36,50,51,52] and dist<20:marks.append('位移短')
   if s in [2,9,13,16,21,22,37] and max([a[1] for a in pts if a] or [0])-min([a[1] for a in pts if a] or [0])<10:marks.append('高度弱')
   stats.append(dict(area=area,alone=sizes,ratio=ratio,box=box,centres=pts,travel=dist,delta=delta,bgr=colors,marks=marks))
  rows.append(dict(id=id+'-'+g+'-'+str(i),feature=names[s-1],sha=sha,objects=stats))
 (root/(id+'.json')).write_text(json.dumps(rows,ensure_ascii=False))
 a=[v for r in rows for v in r['objects']]
 print(id,names[s-1],min(min(v['area']) for v in a),min(min(v['ratio']) for v in a),*[sum(any(z in v['marks'] for v in r['objects']) for r in rows) for z in ['不足12','遮挡','变化弱','小目标','位移短','高度弱','边界']],flush=True)
if __name__=='__main__':
 for s in map(int,sys.argv[2:] or range(1,53)):check(s,sys.argv[1])
