"""Atlas E4 dual-view fixed trials. Python 3.10+, standard library only."""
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
            if p.name in ('summary.csv','predictions.csv','status.json','errors.jsonl','config.json') or re.fullmatch(r'\d{2}-N[23]D1P[01]-[0-8]\.json',p.name): a.write(p,p.name)
    out.with_suffix('.tmp').replace(out)
    print(f'有效预测 {count}/{total}，结果包 {out}')
def run(z,jobs,config,key,base,transport=send):
    folder=base/result_name(config)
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
            row.update(view=config['view'],plan='-'.join(map(str,j['plans'][k-1])) if ok else '',parsed=int(ok),target=target,earliest=gold,pick='',start='',hit='',time_hit='',exact='',success='',mae='',elapsed=rec['elapsed'])
            if ok:
                h.append((j['images'],a))
                row.update(pick=k,start=t,hit=int(k in targets),time_hit=int(t==gold),exact=int([t,k] in j["valid"] and t==gold),success=int([t,k] in j['valid']),mae=abs(t-gold))
            else:
                print('格式无效，该历史链后续题暂停',ident)
                if transport is not None and sum(1 for x in rows[-2:] if not x['parsed'])==2:
                    rows.append(row)
                    raise ValueError('连续三条格式错误，已停止，检查平台及模型输出。')
            rows.append(row)
    finally:
        report(folder,rows,len(jobs))
    return sum(r['parsed'] for r in rows)==len(jobs)

def result_name(config):
    return ('mock-' if config.get('mock') else '')+'results-'+config['view']+'-'+sha(encode(config))[:16]

def mock(url,key,body):
    req=json.loads(body)
    responses=url.endswith('/responses')
    content=req['input' if responses else 'messages'][0]['content']
    imgs=[c for c in content if 'image_url' in c]
    if not len(imgs) in (5,10,15):raise ValueError('unexpected history')
    for c in imgs:
        uri=c['image_url'] if responses else c['image_url']['url']
        if not uri.startswith('data:image/png;base64,iVBOR'):raise ValueError('unexpected image')
    if responses:return {'output':[{'type':'message','content':[{'type':'output_text','text':'1 8'}]}]}
    return {'choices':[{'finish_reason':'stop','message':{'content':'1 8'}}]}

def select(jobs,view):
    return [dict(j,images=[p.replace('/full/','/'+view+'/') for p in j['images']]) for j in jobs]

def main():
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--check',action='store_true',help='只渲染和验证两种视角')
    mode.add_argument('--mock',action='store_true',help='离线模拟，不访问 API')
    mode.add_argument('--rescore',type=Path,help='复算一个结果包，自动读取视角与场地')
    parser.add_argument('--view',choices=['full','limited','both'],default='full')
    parser.add_argument('--scenes',help='逗号分隔的场景编号')
    parser.add_argument('--only01',action='store_true')
    args=parser.parse_args()
    path=Path(sys.argv[0]).resolve()
    with zipfile.ZipFile(path) as z:
        raw=z.read('jobs.json')
        d=json.loads(raw)
        version=sha(raw)
        available={j['scene'] for j in d['jobs']}
        scope={'01'} if args.only01 else {f'{int(s):02}' for s in args.scenes.split(',')} if args.scenes else available
        if args.rescore:
            with zipfile.ZipFile(args.rescore) as result:
                cfg=json.loads(result.read('config.json'))
                if cfg['version']!=version or cfg['view'] not in ('full','limited') or cfg['history']!='H1':
                    sys.exit('回传包不匹配')
                scope=set(cfg['scope'])
        if not scope or scope-available:sys.exit('选择了包外的场景')
        jobs=[j for j in d['jobs'] if j['scene'] in scope]
        from local_render import prepare
        frames=prepare(z,path,d,jobs)
        if args.check:return 0
        if args.rescore:
            base=path.parent/'rescore'/sha(args.rescore.read_bytes())[:16]
            folder=base/result_name(cfg)
            folder.mkdir(parents=True,exist_ok=True)
            with zipfile.ZipFile(args.rescore) as result:
                for j in jobs:
                    name=j['id']+'.json'
                    if name in result.namelist():(folder/name).write_bytes(result.read(name))
            return 0 if run(frames,select(jobs,cfg['view']),cfg,'',base,None) else 2
        views=('full','limited') if args.view=='both' else (args.view,)
        print('L2 H1 D1',*views,len(jobs)*len(views),'次预测')
        if args.mock:
            print('仅本地模拟，固定输出，不计入模型成绩。')
            url,model,key='https://mock.invalid/v1/chat/completions','mock',''
        else:
            print('输入密钥后将开始付费请求。仅使用此平台专用密钥。')
            url=endpoint(input('HTTPS API Base 或完整地址 [https://home.conc.tech:9999] > ').strip() or 'https://home.conc.tech:9999')
            model=input('模型 ID > ').strip()
            if not model:sys.exit('模型不能为空')
            print('请求地址',url)
            key=getpass.getpass('该平台 API Key（隐藏输入）> ').strip()
            if not key:sys.exit('密钥不能为空')
        for view in views:
            cfg=dict(version=version,view=view,history='H1',scope=sorted(scope),mock=args.mock,model=model,url=url)
            if args.mock and view=='limited':cfg['url']='https://mock.invalid/v1/responses'
            if not run(frames,select(jobs,view),cfg,key,path.parent,mock if args.mock else send):return 2
        return 0

if __name__=='__main__':
    try: sys.exit(main())
    except KeyboardInterrupt: sys.exit('已暂停，重跑相同命令可继续。')
    except Exception as e:
        sys.exit('已停止，检查系统依赖、磁盘、平台权限、多图限制及结果记录。'+type(e).__name__+' '+str(getattr(e,'code','')))
