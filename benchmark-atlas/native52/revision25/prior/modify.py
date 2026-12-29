from pathlib import Path
p=Path('vision.py')
x=Path('preliminary/vision.py').read_text().replace('import json,math','import json,math\nfrom special import split_pixels,ships,carousel,balls,extra')
x=x.replace("return [Strip(b,k) for k in range(len(b['slots']))],b['ref']","""bank=[Strip(b,k) for k in range(len(b['slots']))]
        if s==16:
            import copy
            original=bank
            bank=[]
            for k in range(n):
                charts=[copy.copy(z) for z in original];split_pixels(charts,k);bank.append(charts[k])
        return bank,b['ref']""")
x=x.replace('solve_old(s,a)','solve_old(s,a,p)').replace('l,r=sorted([u+v*(10-t),u+v*(6-t)])','l,r=sorted([u+v*(10-t),u+v*(6-t)] if p else [u+v*t,u+v*(t+4)])')
x=x.replace('    def fit(p):','''    if s==20:
        obs=ships(n,frames).tolist()
        parts=[(c,np.array(obs[i]),cost) for i,(c,v,cost) in enumerate(parts)]
    if s==48:
        obs=[c.compare(frames)[0].tolist() for c in extra(48,n)]
        if len(parts):obs[0]=parts[0][1].tolist()
    def fit(p):''')
x=x.replace("z=[(5*((.85/max(.01,v[-1]-.05))**(1/1.65))) if i==0 else 11,.05,.5];loss=0","""z=[5*(.85/max(.01,obs[i][-1]-obs[i][0]))**(1/1.65),.05,.5];loss=0""")
x=x.replace('if s==50:p=int((a[0][1]*(obs[0][2]-obs[0][1])<0) and a[0][1]*(obs[0][3]-obs[0][2])>0)','''if s==50:a,p=balls(n,frames,obs)
    if s==32:
        p=int(abs(obs[0][1]-obs[0][0])>.16)
        for z,h in zip(a,carousel(n,frames,a[0][0],p,clock(s,p))):z[2]=float(h)''')
p.write_text(x)
for file in ('predict.py','score.py'):
 p=Path(file);s=p.read_text().replace("'worker.py','vision.py','physics.py','public.json'","'worker.py','vision.py','physics.py','public.json','special.py'").replace("['banks/'+sid+n+'.npz' for n in '23']","['banks/'+sid+n+'.npz' for n in '23']+[str(q) for q in sorted(Path('aux').glob(sid+'?.npz'))]")
 p.write_text(s)
