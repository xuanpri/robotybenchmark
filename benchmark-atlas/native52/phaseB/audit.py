from pathlib import Path
import csv, math, json, hashlib, itertools, gzip, os
from collections import Counter, defaultdict
HERE=Path(__file__).resolve().parent
os.chdir(HERE.parent)
def read(p):return json.loads(Path(p).read_text())
jobs=read('jobs.json')['jobs']
m=read('phaseA/measurements.json')
def order(s,n,obs):
    if s in (6,7,12,15,21,22,25,29,31,32,33,34,35,36,50):return
    y=s in (8,10,17,30,46,48)
    ids=list(range(2 if s in (41,42,43,44) else n))
    exp=[0,2,1] if n==3 else [0,1]
    if s in (3,20) or (y and s not in (10,48)):exp.reverse()
    if s in (11,19,41,42,43,44):exp=ids.copy()
    if s==13 and n==3:exp=[2,0,1]
    if s==14:
        return obs[1][1]>=min(obs[i][1] for i in ids if i!=1) or (n==3 and obs[0][0]>=obs[2][0])
    return sorted(ids,key=lambda i:obs[i][int(y)])!=exp
times=[0,1,2,3,5]
names={x['scene']:x['name'] for x in csv.DictReader(open('phaseA/scenes.csv',encoding='utf-8-sig'))}
labels={'方向':'开局方位与题面反向','机身':'外部表面进入机身或头部核心','接触':'碰撞响应时两球仍分离','轮底':'轮底支撑距离异常','支撑':'目标底部中心支撑需核实','跳变':'原生机器人位置跳变','高速':'原生机器人移动过快','共用':'不同槽共用网格','重放':'逆序加载不一致','换件':'槽内可见部件变化','标色':'未找到指定身份色','重叠':'不同目标的几何核心重叠','跨帧':'直线插值下目标可能相交','回卷':'粒子循环回到供料端','管序':'液滴横向顺序偏离阀名，需按管口确认','轨迹':'目标部件位移过大','配准':'目标轨迹与物理记录不符','空槽':'没有可见部件'}
hard={'方向','机身','接触','共用','重放','标色','配准','空槽'}
def length(v):return math.sqrt(sum(x*x for x in v))
def delta(a,b):return [x-y for x,y in zip(a,b)]
def radius(p):return max(0,min([p[11] or 0]+[(p[i+3]-p[i])/2 for i in range(2,5)]))
def signature(x):return [[p[:2] for p in o['parts']] for o in x['objects']]
def check(s,a,w,me,nat):
    evidence=defaultdict(list)
    def flag(k,t,v):evidence[k].append([t,v])
    n=len(w['a'])
    assert [x['j'] for x in a]==list(range(5)) and n==int(a[0]['id'][4])
    centres=[o['centres'][0] for o in me['objects']]
    if order(s,n,centres):flag('管序' if s==52 else '方向',0,centres)
    for x in nat:
        if math.dist(x['left'],x['right'])>.02:flag('跳变','原生'+str(x['t']),[x['left'],x['right']])
    for x,y in zip(nat,nat[1:]):
        speed=4*math.dist(x['pos'],y['pos'])
        if speed>4:flag('高速','原生'+str(y['t']),round(speed,4))
    peak=0
    for j,x in enumerate(a):
        t=times[j];O=x['objects']
        assert len(O)==n+int(s in (34,48))
        if x['shared']:flag('共用',t,True)
        if not x['replay']:flag('重放',t,True)
        if not x['stable'] or signature(x)!=signature(a[0]):flag('换件',t,x['stable'])
        if x['body']['cuts']:flag('机身',t,x['body']['cuts'])
        for k,b in enumerate(x['body']['wheels']):
            if not b['hit'] or abs(b['hit'][0])>.02:flag('轮底',t,[k,b])
        for k,o in enumerate(O):
            if not o['parts']:flag('空槽',t,k)
            if s in (21,31,32):
                c=['df7a40','458f95','8970a6' if s==31 else 'bb995e'][k]
                if not any(p[12]==c for p in o['parts']):flag('标色',t,[k,c])
            if 'gap' in o and s!=8 and (not o['gap'] or abs(o['gap'][0])>.02):flag('支撑',t,[k,o['gap']])
            if s==50:
                q=.012+.605*(w['contacts']['positions'][j][k]+2.89)/5.78
                if abs(o['parts'][0][8]-(-3.59+7.21*q))>.001:flag('配准',t,k)
            if j and signature(x)==signature(a[j-1]):
                for l,(p,old) in enumerate(zip(o['parts'],a[j-1]['objects'][k]['parts'])):
                    v=math.dist(p[8:11],old[8:11])/(t-times[j-1]);peak=max(peak,v)
                    if v>4:flag('轨迹',t,[k,l,round(v,4)])
                    if s==40 and p[9]-old[9]>.15 and old[10]-p[10]>.15:flag('回卷',t,[k,l,old[8:11],p[8:11]])
        for k,l in itertools.combinations(range(len(O)),2):
            A,B=O[k],O[l]
            sweep=j and s in (6,7,10,11,12,14,15,17,36,50) and signature(x)==signature(a[j-1])
            if not sweep and any(A['bounds'][z+3]<=B['bounds'][z] or B['bounds'][z+3]<=A['bounds'][z] for z in range(3)):continue
            for i,p in enumerate(A['parts']):
                if radius(p)<=0:continue
                for h,q in enumerate(B['parts']):
                    if radius(q)<=0:continue
                    r=radius(p)+radius(q);v=delta(p[8:11],q[8:11])
                    if length(v)<r-.02:flag('重叠',t,[k,l,i,h,round(r-length(v),4)])
                    if sweep:
                        P=a[j-1]['objects'][k]['parts'][i];Q=a[j-1]['objects'][l]['parts'][h]
                        u=delta(P[8:11],Q[8:11]);d=delta(v,u);r=min(r,radius(P)+radius(Q))
                        if length(d)<.001 or min(length(u),length(v))<r-.02:continue
                        f=-sum(b*c for b,c in zip(u,d))/sum(b*b for b in d)
                        if 0<f<1 and length([b+f*c for b,c in zip(u,d)])<r-.02:flag('跨帧',t,[k,l,i,h,round(f,4)])
    if s==50:
        for t,i,j in w['contacts']['hits']:
            if t>5:continue
            gap=sum(7.21*.605/5.78*(.175+.105*math.sqrt(w['a'][k][2]))-(a[0]['objects'][k]['parts'][0][5]-a[0]['objects'][k]['parts'][0][2])/2 for k in (i,j))
            if gap>.02:flag('接触',round(t,5),[i,j,round(gap,5)])
    return dict(evidence),round(peak,4)
def run():
    rows=[];scenes=[];details={}
    for sid in sorted(names):
        s=int(sid);data=json.load(gzip.open(HERE/'raw'/f'{sid}.json.gz'))
        worlds=read('worlds/'+sid+'.json')
        mm={o['id']:o for o in m[sid]['after']}
        rr=defaultdict(list)
        for x in data['frames']:rr[x['id']].append(x)
        counts=Counter();allflags=Counter()
        for job in jobs:
            if job['scene']!=sid:continue
            id=job['id'];me=mm[id]
            assert len(job['images'])==5 and [hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in job['images']]==me['sha'],id
            w=worlds[job['group']][job['world']]
            flags,peak=check(s,rr[id],w,me,data['native'])
            state='确认问题' if hard.intersection(flags) else '需复看' if flags else '未检出'
            counts[state]+=1;allflags.update(flags.keys())
            rows.append(dict(id=id,status=state,issues='、'.join(flags),peak=peak,first=job['images'][0]))
            details[id]=dict(flags=flags,centres=[o['centres'][0] for o in me['objects']],prompt=job['prompt'][0],images=job['images'])
        assert sum(counts.values())==len(mm)==len(rr)==36
        nativecuts=[x['t'] for x in data['native'] if x['cuts']]
        wheels=[x['t'] for x in data['native'] if any(not b['hit'] or abs(b['hit'][0])>.02 for b in x['wheels'])]
        scenes.append(dict(scene=sid,name=names[sid],status=next(k for k in ('确认问题','需复看','未检出') if counts[k]),fail=counts['确认问题'],review=counts['需复看'],clear=counts['未检出'],issues='，'.join(k+str(v) for k,v in allflags.items()),native=len(data['native']),core_times=nativecuts,wheel_times=wheels))
        if allflags:print(sid,scenes[-1]['issues'],flush=True)
    for name,seq in [('trials',rows),('scenes',scenes)]:
        with open(HERE/(name+'.csv'),'w',encoding='utf-8-sig') as f:
            w=csv.DictWriter(f,fieldnames=seq[0]);w.writeheader();w.writerows(seq)
        print(name,Counter(r['status'] for r in seq))
    (HERE/'details.json').write_text(json.dumps(details,ensure_ascii=False))
if __name__=='__main__':run()
