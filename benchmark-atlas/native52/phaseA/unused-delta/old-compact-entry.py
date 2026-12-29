"""Portable frozen Full trials. Python 3.10+, standard library only."""
import argparse,base64,csv,getpass,hashlib,json,re,sys,time,urllib.request,urllib.parse,zipfile
from pathlib import Path
from collections import defaultdict

def encode(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True).encode()
def sha(b):
    return hashlib.sha256(b).hexdigest()
def write(p,x):
    temp=p.with_suffix('.tmp')
    temp.write_bytes(encode(x))
    temp.replace(p)
def endpoint(s):
    u=urllib.parse.urlsplit(s)
    if not u.hostname or u.scheme!='https' or u.username is not None or u.query or u.fragment or any(c.isspace() for c in s):
        raise ValueError('请填写 HTTPS API 地址，不要附带密钥、查询参数或登录信息')
    s=s.rstrip('/')
    if not u.path.strip('/'): s+='/v1'
    if not s.endswith(('/responses','/chat/completions')): s+='/chat/completions'
    return s

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None
def send(url,key,body):
    req=urllib.request.Request(url,data=body,headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'})
    with urllib.request.build_opener(NoRedirect).open(req,timeout=360) as resp:
        return json.load(resp)
def answer(r):
    if r.get('choices') and r['choices'][0].get('finish_reason')=='length':return ''
    if r.get('choices'):
        return r['choices'][0]['message']['content'].strip()
    return (r.get('output_text') or ''.join(c['text'] for m in r.get('output',[]) if m.get('type')=='message' for c in m['content'] if c.get('type')=='output_text')).strip()
def payload(z,j,h,config):
    responses=config['url'].endswith('/responses')
    content=[]
    def text(t):
        content.append(dict(type='input_text' if responses else 'text',text=t))
    def images(paths):
        for p in paths:
            uri='data:image/png;base64,'+base64.b64encode(z.read(p)).decode()
            content.append(dict(type='input_image',image_url=uri) if responses else dict(type='image_url',image_url={'url':uri}))
    text(j['prompt'][0])
    for paths,a in h:
        text('往题。')
        images(paths)
        text('当时你的预测为 '+a+'。')
    text('当前新题。')
    images(j['images'])
    text(j['prompt'][1])
    return encode({'model':config['model'],'input' if responses else 'messages':[dict(role='user',content=content)]})
def report(folder,rows,total):
    groups=defaultdict(list)
    for r in rows:
        for n in ('all',r['round']):
            groups[r['scene'],r['group'],n].append(r)
    summary=[]
    for (s,g,n),rs in groups.items():
        valid=[r for r in rs if r['parsed']]
        summary.append(dict(scene=s,group=g,round=n,received=len(rs),parsed=len(valid),
            **{k:sum(r[k] for r in valid)/len(valid) if valid else '' for k in ('hit','time_hit','exact','success','mae')}))
    for name,data in [('predictions',rows),('summary',summary)]:
        if data:
            with (folder/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
                w=csv.DictWriter(f,fieldnames=data[0].keys())
                w.writeheader()
                w.writerows(data)
    count=sum(r['parsed'] for r in rows)
    write(folder/'status.json',dict(expected=total,received=len(rows),parsed=count,complete=count==total))
    out=folder.with_suffix('.zip')
    with zipfile.ZipFile(out.with_suffix('.tmp'),'w',zipfile.ZIP_DEFLATED) as a:
        for p in folder.iterdir():
            if p.suffix in ('.json','.csv','.jsonl'): a.write(p,p.name)
    out.with_suffix('.tmp').replace(out)
    print(f'有效预测 {count}/{total}，结果包 {out}')
def run(z,jobs,config,key,base,transport=send):
    folder=base/('results-full-'+sha(encode(config))[:16])
    folder.mkdir(exist_ok=True)
    write(folder/'config.json',config)
    hist=defaultdict(list)
    rows=[]
    try:
        for i,j in enumerate(jobs,1):
            h=hist[j['scene'],j['group'],j['chain']]
            if len(h)!=j['round']-1:
                if (folder/(j['id']+'.json')).exists():raise ValueError('历史记录缺失')
                continue
            ident=j['id']
            p=folder/(ident+'.json')
            body=payload(z,j,h,config)
            digest=sha(body)
            if not p.exists():
                if transport is None:continue
                print(f'{i}/{len(jobs)}  {ident}',flush=True)
                start=time.time()
                try:
                    resp=transport(config['url'],key,body)
                    if resp.get('error') or resp.get('status') in ('failed','incomplete') or not answer(resp):
                        raise ValueError('接口未返回完整文本')
                    if key and key in json.dumps(resp,ensure_ascii=False):
                        raise ValueError('响应包含密钥，拒绝保存')
                    write(p,dict(id=ident,request_hash=digest,images=j['images'],started=start,elapsed=time.time()-start,response=resp,sim_time=5))
                except Exception as e:
                    with (folder/'errors.jsonl').open('ab') as f:
                        f.write(encode(dict(id=ident,time=start,error=type(e).__name__,code=getattr(e,'code',None)))+b'\n')
                    raise
            rec=json.loads(p.read_bytes())
            if rec['request_hash']!=digest or rec['id']!=ident: raise ValueError('续跑记录不一致')
            resp=rec['response']
            a=answer(resp)
            m=re.fullmatch(r'(\d{1,2})\s+(\d{1,2})',a)
            k,t=map(int,m.groups()) if m else (0,0)
            s=j['scene']
            ok=1<=k<=len(j['plans']) and j['low']<=t<=j['high']
            gold=j['valid'][0][0]
            targets=[k for sec,k in j['valid'] if sec==gold]
            target='/'.join(map(str,targets))
            row={x:j[x] for x in ('id','scene','group','round','chain','world','repeat')}
            row.update(plan='-'.join(map(str,j['plans'][k-1])) if ok else '',parsed=int(ok),target=target,earliest=gold,pick='',start='',hit='',time_hit='',exact='',success='',mae='',elapsed=rec['elapsed'])
            if ok:
                h.append((j['images'],a))
                row.update(pick=k,start=t,hit=int(k in targets),time_hit=int(t==gold),exact=int([t,k] in j["valid"] and t==gold),success=int([t,k] in j['valid']),mae=abs(t-gold))
            else: print('格式无效，该历史链后续题暂停',ident)
            rows.append(row)
    finally:
        report(folder,rows,len(jobs))
    return sum(r['parsed'] for r in rows)==len(jobs)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--only01',action='store_true')
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--scenes',help='逗号分隔的场景编号')
    parser.add_argument('--rescore',type=Path,help='离线复算回传包')
    args=parser.parse_args()
    path=Path(sys.argv[0]).resolve()
    with zipfile.ZipFile(path) as z:
        raw=z.read('jobs.json')
        d=json.loads(raw)
        if 'deltas' in d:
            from compact import Frames
            z=Frames(z,d)
            verify=z.verify
        else:
            verify=lambda p,v: sha(z.read(p))==v
        for p,v in d['hashes'].items():
            if not verify(p,v): raise ValueError('图片校验失败 '+p)
        chosen={'01'} if args.only01 else {f'{int(s):02}' for s in args.scenes.split(',')} if args.scenes else set()
        jobs=[j for j in d['jobs'] if not chosen or j['scene'] in chosen]
        if not jobs or chosen-{j['scene'] for j in jobs}:sys.exit('选择了包外的场景')
        if args.rescore:
            with zipfile.ZipFile(args.rescore) as result:
                config=json.loads(result.read('config.json'))
                if config['version']!=sha(raw):sys.exit('回传包不匹配')
                jobs=[j for j in d['jobs'] if j['scene'] in config['scope']]
                base=path.parent/'rescore'
                folder=base/('results-full-'+sha(encode(config))[:16])
                folder.mkdir(parents=True,exist_ok=True)
                for j in jobs:
                    name=j['id']+'.json'
                    if name in result.namelist(): (folder/name).write_bytes(result.read(name))
                    elif (folder/name).exists():sys.exit('此复算目录已有其他结果')
                return 0 if run(z,jobs,config,'',base,None) else 2
        print(f'Full · {len(jobs)} 次预测 · 已校验 {len(d["hashes"])} 张图片')
        if args.check: return 0
        print('Full 开环试验，未获历史必要性或正式配对认证。完整运行可能产生较高费用。')
        url=endpoint(input('新平台 API Base 或完整请求地址 > ').strip())
        model=input('模型 ID > ').strip()
        if not model: raise ValueError('模型不能为空')
        print('请求地址',url)
        key=getpass.getpass('该平台 API Key（隐藏输入）> ').strip()
        if not key: raise ValueError('密钥不能为空')
        config=dict(url=url,model=model,version=sha(raw),view='Full',history='H1',scope=sorted({j['scene'] for j in jobs}))
        return 0 if run(z,jobs,config,key,path.parent) else 2
if __name__=='__main__':
    try: sys.exit(main())
    except KeyboardInterrupt: sys.exit('已暂停')
    except Exception as e:
        sys.exit('已停止，请检查地址、模型、权限及平台多图限制。'+type(e).__name__+' '+str(getattr(e,'code','')))
