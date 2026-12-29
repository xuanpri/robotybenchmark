from pathlib import Path
import json
s=Path('refined.js').read_text()
s=s.replace('.103-.081*u,.47+.50*u,.79-.84*u','.106-.087*u,.50+.58*u,.785-1.04*u').replace('.103-.081*q,.47+.50*q,.79-.84*q','.106-.087*q,.50+.58*q,.785-1.04*q')
s=s.replace('1.404+.37*maturity','1.40+.31*maturity').replace('.063+.28*maturity','.066+.31*maturity')
s=s.replace('1+.11*maturity,1.48-1.03*maturity,1+.065*maturity','1+.054*maturity,1.51-1.12*maturity,1+.032*maturity')
s=s.replace('1.32*u;buoy','1.32*u;buoy')
s=s.replace('a.scale.setScalar(.126+.193*v);a.position.y=.86-.15*v','a.scale.setScalar(.132+.181*v);a.position.y=.80-.09*v')
s=s.replace('h[0].scale.x=h[0].scale.z=1.48','h[0].scale.x=h[0].scale.z=1.54')
s=s.replace('1.115*maturity-.60*j-.09','1.19*maturity-.56*j-.115')
Path('detail.js').write_text(s)
d={1:None,2:[.18,2.93,5.46,0,1.52,-.77,31],5:[-.58,3.45,6.5,0,1,-.7,31],11:[.02,11.7,4,.02,.7,-.42,43],21:[-.84,4.22,5.9,.37,1.35,-.05,38],30:[-.1,9.6,-1.61,0,1,-.82,31],32:[0,10.3,.22,0,1,-1.18,37],33:[-.6,7.7,5.9,0,1,-.94,33],35:[-.7,10.2,-2.48,-.9,.16,-1.46,31],40:[.3,3.95,5.8,0,1,-.38,28],46:[0,8.6,-2.35,.06,.99,-.82,32],49:[.38,3.5,5.53,0,1.05,-.5,30],51:[0,8.63,1.5,0,.85,-.59,28]}
Path('phaseA/detail.json').write_text(json.dumps(d))
