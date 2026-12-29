from pathlib import Path
def change(f,*pairs):
 p=Path(f);x=p.read_text()
 for a,b in pairs:
  assert a in x,a
  x=x.replace(a,b)
 p.write_text(x)
change('bundle.mjs',("['walkway','domino'","['traffic','walkway','domino'"))
change('variables.js',('[14,35,46]','[12,14,35,46]'),('   if(s===14){',"""   if(s===12&&near(y,.034)&&near(k.scale.y,.028)){k.scale.y=.004;k.position.y=.012}
   if(s===14){"""),('  if(s===29){',"""  if(s===51){
   // Continuous anti-slip skin directly on the rollers at each rack elevation.
   const v=o.getWorldPosition(new T.Vector3())
   box(extra,'rubber',v.x,v.y-.016,v.z,i===2?.89:1.24,.015,2.41)
  }
  if(s===29){"""),('const f=((u*2.27+j*.20+(pulse?.31:0))%1+1)%1','const f=.03+.40*(u+.18)+j*.145+(pulse?.075:0)'))
change('fit-native.js',('4:[0,0,.26]','4:[0,0,-.38]'),('16:[0,0,-.36]','16:[.1,0,-.49]'),('18:[0,0,-.12]','18:[0,0,0]'),('20:[0,0,.23]','20:[0,.066,0]'),('21:[0,0,-.12]','21:[0,0,0]'),('28:[0,0,.15]','28:[0,0,0]'),('34:[0,0,.15]','34:[0,0,0]'),(' if(s===17)box',""" if(s===19)box(deck,'concrete',-.78,-.024,3.10,1.17,.06,1.46)
 if(s===20)box(deck,'oak',-1.6,.031,1.15,4.41,.073,1.45)
 if(s===21)box(deck,'iron',-1.34,-.013,2.59,.76,.027,.29)
 if(s===28)box(deck,'oak',-.58,-.019,.73,1.24,.043,.25)
 if(s===34)box(deck,'steel',1.92,-.021,1.21,.48,.048,.31)
 if(s===17)box"""),('  if(movingArm){',"""  if(s===18){
   // Keep both wheels across the ramp, then steer onto the landing.
   const f=Math.max(0,Math.min(1,(-p.x-1.13)/.52))
   b.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),f)
  }
  if(movingArm){"""))
