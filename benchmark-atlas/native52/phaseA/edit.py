import json
from pathlib import Path
p=Path('tune.js');s=p.read_text();cams=json.load(open('tune.json'))
def sub(x,y):
 global s
 assert s.count(x)==1,x
 s=s.replace(x,y)
def view(i,*a):cams[str(i)]=a
def save():
 p.write_text(s);Path('tune.json').write_text(json.dumps(cams,indent=1))
sub('1.404+.37*maturity','1.525+.94*u')
sub('.063+.28*maturity','.12+.16*maturity')
sub('case 2:o.position',"""case 2:o.position""")
sub('const fruits=s===26',"""if(s===2){
   // A continuous milk head connects the rising bubbles to the pot.
   const column=cyl(extra,'milk',0,0,0,.53,1)
   o.parent.add===undefined||column.position.copy(o.getWorldPosition(new T.Vector3()))
   column.scale.x=column.scale.z=i===2?.86:1
   drive(i,u=>{column.scale.y=.14+.94*u;column.position.y=1.39+column.scale.y/2})
  }
  const fruits=s===26""")
sub('o.parent.add===undefined||','')
view(2,-.38,2.88,5.55,0,1.46,-.88,32)
sub('jet.scale.x=jet.scale.z=2.65;jet.scale.y=(p?[0,1,3,5].includes(t):t%2===0)?1.03:.24','jet.scale.x=jet.scale.z=4.65;jet.scale.y=(p?[0,1,3,5].includes(t):t%2===0)?1.02:.62')
view(3,.22,2.15,4.94,0,1.53,-.75,31)
sub('-4.49+1.13*i+1.68','-4.42+1.08*i+1.64')
view(6,-2,9,1,-1.95,.86,.12,41)
sub('3.98-1.94*a','4.04-2.16*a')
view(7,0,11.3,-.67,0,.58,-.94,31)
view(9,.2,4.52,9.2,0,1.12,-.86,33)
save()
