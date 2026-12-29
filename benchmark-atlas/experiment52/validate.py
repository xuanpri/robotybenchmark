"""Build researcher evidence from emitted files, never from rollout scores."""
from prompts import *
import re,csv,hashlib,os,struct
os.chdir(ROOT)
def digest(data):return hashlib.sha256(data).hexdigest()
def old_valid(s,w):
    result=[]
    for t in range(6 if s==27 else 7,16):
        if s==27:
            values=[1-(1-x)*math.exp(-(r-e)*(t+3)) for x,r,e in w['bots']]
            if abs(max(values)-.53)<.04: result.append([t,1+values.index(max(values))])
        else:
            for k,centre in enumerate([-.133,1.313]):
                for u,v in w['bots']:
                    a,b=sorted(u+v*(10-q if w['p'] else q) for q in (t,t+4))
                    path=[-1.82+4.82*(1-abs(x%2-1)) for x in [a,b,*range(math.floor(a)+1,math.ceil(b))]]
                    if min(path)<=centre+.8 and max(path)>=centre-.8:break
                else:result.append([t,k+1])
    return result
def table(name,rows):
    with open(name,'w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
def build():
    hashes={};jobs=[];reports=[];checks=[];contrast=[];errors=[];risk=[]
    for s,r in DESIGN.items():
        sid=f'{s:02}';old=s in (27,36)
        data=json.loads((Path(f'../design52/frozen/{sid}/design.json') if old else Path(f'worlds/{sid}.json')).read_bytes())
        seen={};starts={};passed=0;draws={};traces=0;count=0
        for g,ws in data.items():
            n,p=int(g[1]),int(g[-1]);assert len(ws)==9
            opts=[[i] for i in range(3 if s==27 and n==3 else 2)] if old else plans(s,n)
            low=7 if s==36 else 6;high=15 if old else LIMIT.get(s,16)
            assert not set.intersection(*(set(map(tuple,w['valid'])) for w in ws)),(s,g,'fixed')
            text=prompt(s,n)
            assert len(text)==2 and not re.search(r'N[23]|P[01]|H1|D1|seed|正确答案|反向|折返|速度|轨迹|相位|\.png|[0-9]米|%', ''.join(text)),(s,text)
            for j,w in enumerate(ws):
                assert j==w['index'] and w['p']==p and w['n']==n
                a=w['bots'] if old else w['a']
                draws[n,p,j]=a
                valid=w['valid']
                assert valid and valid==(old_valid(s,w) if old else evaluate(s,a,p)),(sid,g,j)
                if not old:
                    assert w['frames']==[sample(s,a,p,t) for t in OBS]
                    for (t,k),log in zip(valid,w['logs'],strict=True):
                        assert run(s,a,p,t,opts[k-1],lambda t:sample(s,a,p,t),True)==log and log
                starts[n,p,j]={(t,opts[k-1][0]) for t,k in valid if t==valid[0][0]}
                count+=len(opts)*(high-low+1);traces+=len(valid)
                directory=Path(f'../design52/frozen/{sid}/full/{g}/{j}' if old else f'frames/{sid}/{g}/{j}')
                paths=[];img=[]
                for k,t in enumerate(OBS):
                    fp=directory/f'{t if old else k}.png'
                    name=str(fp).removeprefix('../')
                    raw=fp.read_bytes();assert raw[:8]==b'\x89PNG\r\n\x1a\n'
                    assert struct.unpack('>II',raw[16:24])==((832,520) if old else (640,400)),(s,raw[16:24])
                    img.append(digest(raw));paths.append(name);hashes[name]=img[-1]
                tid=f'{sid}-{g}-{j}'
                if tuple(img) in seen and seen[tuple(img)][0]!=valid:errors.append((tid,'identical history',seen[tuple(img)][1]))
                seen[tuple(img)]=(valid,tid)
                lo=move=early=hidden=''
                if not old:
                    records=json.loads((directory/'audit.json').read_bytes())
                    assert len(records)==5 and all(len(z['mask'])==n for z in records)
                    lo=min(min(z['mask']) for z in records)
                    total=min(sum(z['mask']) for z in records)
                    move=sum(z['motion']>=64 for z in records[1:4])
                    early=min(z['first'] for z in records[:4])
                    hidden=records[-1]['first']
                    if lo<12 or total<32 or move<2 or early<32 or hidden:errors.append((tid,'pixels',lo,move,early,hidden))
                    else:passed+=1
                    if lo<256:risk.append(tid)
                else:passed+=1
                jobs.append(dict(id=tid,scene=sid,group=g,chain=j%3+1,round=j//3+1,world=j,repeat=False,prompt=text,images=paths,valid=valid,plans=opts,low=low,high=high))
                checks.append(dict(id=tid,branches=len(opts)*(high-low+1),successes=len(valid),earliest=valid[0][0],min_pixels=lo,moving_intervals=move,limited_early=early,limited_end=hidden,source='frozen preflight' if old else 'render'))
        for p in range(2):
            changes=[]
            for j in range(9):
                assert draws[2,p,j]==draws[3,p,j][:2]
                x,y=[starts[n,p,j] for n in (2,3)]
                if not x&y:changes.append(j)
                contrast.append(dict(scene=sid,p=p,index=j,N2=sorted(x),N3=sorted(y),disjoint=int(not x&y)))
            assert len(changes)>=3
        for n in (2,3):
            for j in range(9):
                q0,q1=[jobs[-36+(n-2)*18+p*9+j] for p in (0,1)]
                assert q0['prompt']==q1['prompt']
                if all(hashes[a]==hashes[b] for a,b in zip(q0['images'][:4],q1['images'][:4])):errors.append((q0['id'],'P invisible'))
        reports.append(dict(scene=sid,name=r['场景'],worlds=36,branches=count,valid=traces,checked=passed,review=sum(x.startswith(sid+'-') for x in risk),p0=sum(x['disjoint'] for x in contrast[-18:-9]),p1=sum(x['disjoint'] for x in contrast[-9:]),fixed=0,source='旧版冻结' if old else '实验版'))
    assert len(jobs)==1872 and len(hashes)==9360
    table('evidence/scenes.csv',reports);table('evidence/observations.csv',checks);table('evidence/contrasts.csv',contrast)
    (ROOT/'evidence/audit.json').write_text(json.dumps(dict(errors=errors,review=risk,scenes=reports),ensure_ascii=False))
    print('jobs',len(jobs),'frames',len(hashes),'branches',sum(x['branches'] for x in reports),'valid',sum(x['valid'] for x in reports),'review',len(risk),'errors',len(errors),errors[:15])
    if not errors:Path('jobs.json').write_text(json.dumps(dict(jobs=jobs,hashes=hashes),ensure_ascii=False,separators=(',',':')))
    return errors
if __name__=='__main__':sys.exit(bool(build()))
