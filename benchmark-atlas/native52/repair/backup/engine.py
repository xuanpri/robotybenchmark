"""Discrete Full prediction tasks. A plan fixes all control choices, including downstream operations."""
import itertools,json,random,math,sys
from pathlib import Path
from functools import lru_cache
from collision import flight,draw_balls
ROOT=Path(__file__).resolve().parent
DESIGN={int(x['ID']):x for x in json.loads((ROOT.parent/'design52/variables52.json').read_text())}
MULTI={2,4,5,10,23,26,28,30,37,38,40,45,49,51}
CROSS={6,7,12,15,22,29,33,41,42,43,44}
TWO={25,34,50}|CROSS
LIMIT={7:12,12:12,15:11,22:13,29:13,33:13}
PAIR={3,17,23,32,35,47,52}
OBS=[0,1,2,3,5]
def clip(x):return min(1,max(0,x))
def plans(s,n):
    if s==47:return [(a,b,k) for a,b in itertools.combinations(range(n),2) for k in range(2)]
    orders=list(itertools.permutations(range(n))) if s in MULTI else [(i,) for i in range(2 if s in TWO else n)]
    return [a+(k,) for a in orders for k in range(2)] if s in PAIR else orders

def draw(s,r):
    # tau is a crossing time, v is the slope in task coordinates. Both are sampled.
    phase=r.uniform(8.5,12.5)
    order=r.sample(range(3),3)
    a=[]
    for i in range(3):
        tau=r.uniform(7.5,16)
        v=r.uniform(.040,.066)
        if s in MULTI:
            tau=phase+order[i]*(3 if s in (5,30,45) else 2)+r.uniform(-.55,.55)
            if s==10:tau=phase+order[i]*1.6+r.uniform(-.25,.25)
        if s in CROSS:
            tau=r.uniform(6,14);v=r.uniform(.058,.09)
        if s in (41,42,43,44):tau=r.uniform(7,18) if i<2 else r.uniform(8,13)
        if s in (31,32):tau=phase+[0,4,-4][i];v=.08333333333
        if s==25:tau=phase;v=.115
        if s==47:v=r.uniform(.29,.61);tau=r.uniform(5,12)
        if s in (34,50):tau=phase;v=r.uniform(.065,.095)
        if s==46:tau=r.uniform(8.1,16);v=r.uniform(.05,.073)
        a.append([tau,v,r.uniform(.1,.9)])
    return a

def sample(s,a,p,t):
    # Matched interventions rejoin by t=5. P never changes a future law invisibly.
    if s==50:return flight(a,p)["positions"][OBS.index(t)]
    us=[]
    for i,(tau,v,b) in enumerate(a):
        u=t
        if p:
            if s in (6,7,8,9,13,14,17,18,19,21,24,25,31,35,37,38,39,41,42,43,45,47,48,51,52):
                u=[0,2.45,.15,2.95,4,5][int(t)] if t in range(6) else t
            elif s in (11,12,10,33):u=[0,1.6,1.62,3.7,4.5,5][int(t)] if t in range(6) else t
            elif s in (2,4,5,16,20,23,26,28,29,30,32):
                u=[0,3.15,.1,3.35,4,5][int(t)] if t in range(6) else t
        x=.78+v*(u-tau)
        if s in (7,12,15,22,29,33):x=.5+v*(u-tau)
        if s==11:x=1-(max(tau-u,0)/tau)**1.45
        if s==48:x=.05+.85*(u/tau)**1.65
        if s in (31,32):x=(u-tau)*v
        if s==25:x=(u-tau)*v*(-1)**i
        if s==47:x=math.sin((u-tau)*v)
        if s in (34,50):x=t/tau
        if s==1:x=1-math.exp(-v*(t+max(0,12-tau)*.35))
        us.append(x)
    return us

def run(s,a,p,t,plan,get,trace=False):
    n=len(a);k=plan[0];b=plan[-1];end=t;log=[]
    def record(i,start,end,what):
        if trace:log.append([what,i+1,start,end])
    if t<6 or t>LIMIT.get(s,16):return False
    if s in MULTI:
        order=plan[:n];clock=t;done=set();store=[];vol=[get(5)[i] for i in range(n)]
        last=5
        if s==10:
            # Store the first arrival, release the other arrivals in physical order, then dispatch the buffer.
            arrival=[x[0] for x in a]
            if not -1<=t-arrival[k]<=.55 or k!=arrival.index(min(arrival)):return False
            record(k,t,t+1,'移入单格缓存')
            next_free=t+1
            for i in order[1:]:
                if arrival[i]<next_free-.45:return False
                next_free=max(next_free,arrival[i])+1
                record(i,next_free-1,next_free,'直送扫描')
            record(k,next_free,next_free+1,'释放缓存')
            return log if trace else True
        for j,i in enumerate(order):
            tau,v,h=a[i]
            if s==30 and j:
                record(order[j-1],clock,clock+1,'单筐卸货');clock+=1
            span=3 if s in (5,45) else 2
            end=clock+span
            x=get(clock+1)[i]
            if s==2:
                if not .72<=x+v*(.3+h)<=.882:return False
                if any(get(clock)[l]>.9 for l in range(n) if l not in done):return False
            if s==4:
                if not .703<=x<=.86:return False
                store.append((end,.013+.012*h))
            if s==5:
                if not .68<=x<=.88 or get(end)[i]-.12-.04*h>.87:return False
            if s==23:
                if not .705<=x+(.095 if b else -.012)*h<=.865:return False
            if s in (26,30) and not .709<=x<=.858:return False
            if s==28 and not (.69<=x<=.865 and .63<=x-.1*h<=.85):return False
            if s==37:
                for l in range(n):
                    if l not in done:vol[l]+=(clock+1-last)*a[l][1]*n/(n-j)
                last=clock+1
                if not .68<=vol[i]<=.905:return False
            if s==38 and (x<.705 or end>tau+2.6+h):return False
            if s in (40,49):
                amount=clip((end-tau)*(.75+h*.18))-clip((clock-tau)*(.75+h*.18))
                if amount<.72:return False
            if s==45 and (clock<tau-2.6 or end>tau+2.6):return False
            if s==51 and not -.7<=clock-tau<=1:return False
            record(i,clock,end,{2:'关火送杯',4:'起锅暂存',5:'占柜冷却装盒',23:['隔热钳落模','金属钳落模'][b%2],26:'行走采剪入筐',28:'放帘锁止',30:'走至采收区装筐',37:'关阀重分流',38:'遮盖收回',40:'放匹配碗接料取回',45:'装运接电返回',49:'放杯接液上架',51:'放行扫描'}[s])
            done.add(i);clock=end
        if s==4:
            if any(1-(clock-u)*rate<.8 for u,rate in store):return False
            record(i,clock,clock+1,'同步装盘')
        if s==30:record(i,clock,clock+1,'末筐卸货')
        return log if trace else True
    if s in CROSS:
        if s==6:
            if abs(get(t+1)[0]-.78)>.055:return False
            for j in range(1,n):
                if (j-1)==k and abs(get(t+1)[j]-.78)<.16:return False
        elif s==15:
            if k==1:
                if t<7 or t+6>14 or abs(get(t+5)[0]-.5)<.13:return False
            elif any(abs(get(u)[i]-.5)<.116 for i in range(n) for u in range(t,t+4)):return False
        elif s in (7,12,22,29,33):
            for j in range(n):
                start=t+j+(2 if k and j and s not in (7,12) else 0)
                centre=(.32+.36*k) if s in (7,12) else .5
                if min(get(start)[j],get(start+1)[j])<=centre+.107 and max(get(start)[j],get(start+1)[j])>=centre-.107:return False
                record(j,start,start+1,'通过占用区')
        else:
            for j in range(n):
                if k and t<7:return False
                if j<2 and j!=k:continue
                arrival=t+(2+k if j<2 else (4 if k==0 else 3))
                limit=.78 if j<2 else (.81 if k else .72)
                if get(arrival)[j]>=limit:return False
                record(j,t,arrival,'逐段通过')
        record(k,t,t+({15:6 if k else 3,6:1}.get(s,n+2*k if s in (22,29,33) else 4)),'完成路线')
        return log if trace else True
    tau,v,h=a[k]
    x=get(t+1)[k] if s!=50 else None
    if s==1:
        z=get(t+3)
        if not .45<=z[k]<=.53 or z[k]<max(z):return False
        end=t+3
    elif s==3:
        slot=round((t+1)*.25+a[0][2]*2-k*2/n)%2
        if b!=slot or not .718<=x<=.84 or not .68<=get(t+2)[k]<=.95:return False
        record(b,t,t+1,'扣杯');end=t+2
    elif s in (8,17,35,48):
        if s in (17,35) and b!=int(h>.5):return False
        if abs(x-(.9 if s==48 else .78))>.052:return False
        if s==35 and any(i!=k and (a[i][2]>.5)==bool(b) and abs(get(t+1)[i]-.78)<.04 for i in range(n)):return False
        end=t+2
    elif s in (9,11,13,14,16,18,19,20,21,24,39):
        if t<6+(1 if k==1 and s in (11,13,18) else 0):return False
        if s==11:
            if t<tau or t+2>tau+3+h*2:return False
        elif s in (9,13,14,18):
            if t<tau-.35 or t+2>tau+3.1+h:return False
        elif s==16:
            if any(abs(get(u)[k]-.78)>.104 or abs(math.sin((u-tau)*.54))*h>.52 for u in (t,t+1,t+2)):return False
        elif s==19:
            if abs(x-.78)>.072 or abs(get(t+3)[k]-.78-2*v+h*.045)>.072:return False
            record(k,t,t+2,'过入口闸');record(k,t+2,t+4,'过联络闸')
        elif s==20:
            if any(abs(get(u)[k]-.78)>.112 or abs(math.sin((u-tau)*.43))*h>.65 for u in (t,t+1,t+2)):return False
        elif s in (21,24):
            if abs(x-.78)>.065 or abs(x+h*.057-.81)>.052:return False
        elif s==39 and any(abs(get(u)[k]-.78)>.12 for u in range(t,t+3)):return False
        end=t+(4 if s==19 else 2)
    elif s==25:
        if any(abs((u*(-1)**i-.5*k+.5)%1-.5)>.085 for i,u in enumerate(get(t+1))):return False
        if n==3 and k!=int(a[2][2]>.5):return False
        end=t+1
    elif s in (31,32):
        if any(abs((get(u)[k]+.5)%1-.5)>.116 for u in (t,t+2)):return False
        if s==32 and b!=int(math.sin(h*6+(t+1)*.62)>0):return False
        if s==31 and math.cos(h*6+t*.5)<-.78:return False
        end=t+2
    elif s in (34,50):
        outcome=flight(a,p) if s==50 else dict(time=a[0][0],side=exit_side(s,a,p))
        if not t+.6<=outcome['time']<=t+2 or k!=outcome['side']:return False
        end=t+2
    elif s==46:
        if tau!=min(z[0] for z in a) or not tau-3<=t<=tau-1:return False
        end=t+1
    elif s==47:
        z=get(t+1)
        if abs(z[k]-z[plan[1]])>.4 or int(z[k]+z[plan[1]]>0)!=b:return False
        end=t+2
    elif s==52:
        q=[clip((t+2-u)*v0*3) for u,v0,_ in a]
        q[k]*=(.42 if b==0 else 1.65)
        if not .54<=sum(q)<=1.64 or abs(sum(q[i]*a[i][2] for i in range(n))/sum(q)-.5)>.135 or q[k]==0:return False
        end=t+2
    else:raise KeyError(s)
    record(k,t,end,DESIGN[s]['最早选择与计时动作'])
    return log if trace else True

def exit_side(s,a,p=0):
    if s==50:return flight(a,p)['side']
    angle=.17
    for j,(_,_,h) in enumerate(a):
        angle=2*(h-.5)-angle
        if p and not j:angle+=.39
    return int(angle>0)

def evaluate(s,a,p=0):
    @lru_cache(None)
    def get(t):return sample(s,a,p,t)
    opts=plans(s,len(a))
    return [[t,i+1] for t in range(6,17) for i,plan in enumerate(opts) if run(s,a,p,t,plan,get)]

def generate(s):
    seed={42:53442,47:54106}.get(s,52000+s)
    r=random.Random(seed)
    selected=[];same=[];changed=[];attempts=0
    while len(selected)<9:
        attempts+=1
        if attempts>8000:raise RuntimeError((s,"sampling budget"))
        a=draw_balls(r) if s==50 else draw(s,r)
        if not a:continue
        if s in (34,50) and not (evaluate(s,a,1) and evaluate(s,a[:2],1)):continue
        v2=evaluate(s,a[:2])
        if not v2:continue
        v3=evaluate(s,a)
        if not v3:continue
        def first(n,v):
            return {(t,plans(s,n)[i-1][0]) for t,i in v if t==v[0][0]}
        change=not(first(2,v2)&first(3,v3))
        if not change and len(same)>=6:continue
        if s in (7,12,15,22,29,33,41,42,43,44,47):
            if len(selected)==0: common=[set(map(tuple,v)) for v in [v2,v3]]
            next_common=[u & set(map(tuple,v)) for u,v in zip(common,[v2,v3])]
            if len(selected)>2 and any(common) and sum(map(len,next_common))>=sum(map(len,common)):continue
            if len(selected)==8 and any(next_common):continue
            common=next_common
        (changed if change else same).append(attempts)
        selected.append(dict(a=a,seed=seed,draw=attempts,changed=change))
    print(s,len(selected),len(changed),attempts,flush=True)
    if len(selected)!=9:return
    worlds={}
    for n,p in itertools.product([2,3],[0,1]):
        group=f'N{n}D1P{p}'
        worlds[group]=[]
        for j,w in enumerate(selected):
            a=w['a'][:n]
            valid=evaluate(s,a,p)
            assert valid and (s in (34,50) or valid==evaluate(s,a))
            @lru_cache(None)
            def get(t):return sample(s,a,p,t)
            opts=plans(s,n)
            logs=[run(s,a,p,t,opts[k-1],get,True) for t,k in valid]
            assert all(logs)
            worlds[group].append({**w,'a':a,'id':s,'n':n,'p':p,'index':j,'valid':valid,'logs':logs,'plans':opts,'frames':[get(t) for t in OBS],'contacts':flight(a,p) if s==50 else None,'exit':exit_side(s,a,p) if s in (34,50) else None})
    (ROOT/'worlds'/f'{s:02}.json').write_text(json.dumps(worlds,ensure_ascii=False))
if __name__=='__main__':
    from multiprocessing import Pool
    (ROOT/'worlds').mkdir(exist_ok=True)
    with Pool(12) as pool:pool.map(generate,[int(i) for i in sys.argv[1:]] or [i for i in DESIGN if i not in (27,36)])
