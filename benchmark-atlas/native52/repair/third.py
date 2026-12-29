from pathlib import Path
import json
p=Path('fit-native.js')
s=p.read_text().replace('4:[0,0,-.38]','4:[0,0,-.185]').replace('35:[0,0,-.21]','35:[0,0,.53]').replace('38:[0,0,.28]','38:[0,0,-.42]').replace('Math.min(1,Math.max(0,(t-1.75)*1.6))','Math.max(0,1-Math.abs(t-2.5)*4)')
p.write_text(s)
p=Path('full-camera.json')
x=json.loads(p.read_text());x['52']=[6.45,9.4,-1.64,0,1,-1.64,32];p.write_text(json.dumps(x,indent=2))
