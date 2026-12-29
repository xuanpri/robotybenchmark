"""Score sealed predictions. The policy is not imported here."""
import csv,hashlib,json,os,sys,math,statistics
from collections import defaultdict
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
def dump(name,rows):
    with open(name+'.csv','w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def read(p):return json.loads(Path(p).read_bytes())
jobs=read('../jobs.json')['jobs']
names={r['scene']:r['name'] for r in csv.DictReader(open('../phaseA/scenes.csv',encoding='utf-8-sig'))}
def score(folder='predictions',partial=False):
    pairs=read('verified.json') if Path('verified.json').exists() else {}
    rows=[];scenes=[];groups=[];proof={}
    def summary(rs):
        err=[r['mae'] for r in rs if r['parsed']]
        return dict(total=len(rs),**{k:sum(x[k] for x in rs) for k in ['parsed','hit','time_hit','exact','success','count_ok']},mae=round(statistics.mean(err),3) if err else '')
    for sid,name in names.items():
        path=Path(folder,sid+'.json')
        if not path.exists() and partial:continue
        raw=read(path);pred=raw['results'];trial=[]
        assert len(pred)==36
        if not partial:
            key=hashlib.sha256(b''.join(Path(f).read_bytes() for f in ['worker.py','vision.py','physics.py','public.json','special.py']+['banks/'+sid+n+'.npz' for n in '23']+[str(q) for q in sorted(Path('aux').glob(sid+'?.npz'))])).hexdigest()
            assert key==raw['key'],sid
        proof[sid]=hashlib.sha256(path.read_bytes()).hexdigest()
        for j in jobs:
            if j['scene']!=sid:continue
            x=pred[j['id']];t=x['start'];k=x['pick'];v=j['valid']
            best=min(a for a,b in v);options=[b for a,b in v if a==best]
            ok=k is not None and 1<=k<=len(j['plans']) and j['low']<=t<=j['high']
            exact=t==best and k in options
            trial.append(dict(id=j['id'],name=name,group=j['group'],round=j['round'],chain=j['chain'],pick=k,start=t,earliest=best,targets='/'.join(map(str,options)),parsed=int(ok),hit=int(k in options),time_hit=int(t==best),exact=int(exact),success=int([t,k] in v),count_ok=int(x['n']==int(j['group'][1])),mae=abs(t-best) if ok else '',reason='正确' if exact else '未解出' if not ok else '可行但较晚' if [t,k] in v else '仅时刻错误' if k in options else '仅方案错误' if t==best else '方案和时刻均错',input=j['images'][0]))
        rows.extend(trial)
        alias=pairs.get(sid,{})
        counter=('成功集不交' if alias['disjoint'] else '最早解不交') if alias.get('identical') else ''
        sm=summary(trial)
        scenes.append(dict(scene=sid,name=name,**sm,counter=counter))
        for g in sorted(set(r['group'] for r in trial)):groups.append(dict(scene=sid,group=g,**summary([r for r in trial if r['group']==g])))
        print(sid,sm['exact'],sm['success'],sm['parsed'],sm['count_ok'],counter)
    print(summary(rows))
    if partial:return
    assert len(rows)==1872 and len(scenes)==52
    dump('trials',rows);dump('scenes',scenes);dump('groups',groups)
    totals=[dict(group=g,**summary([r for r in rows if g=='all' or r['group']==g])) for g in ['all','N2D1P0','N2D1P1','N3D1P0','N3D1P1']]
    dump('summary',totals);Path('prediction-hashes.json').write_text(json.dumps(proof,indent=2))
if __name__=='__main__':score(partial='--partial' in sys.argv)
