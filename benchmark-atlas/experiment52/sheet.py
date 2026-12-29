from pathlib import Path
import sys
from PIL import Image,ImageDraw
paths=sorted(Path('frames').glob('*/N3D1P1/0/2.png'))
paths=[p for p in paths if int(p.parts[1])>=int(sys.argv[1]) and int(p.parts[1])<=int(sys.argv[2])]
c=Image.new('RGB',(1200,250*((len(paths)+2)//3)))
for i,p in enumerate(paths):
 x=i%3*400;y=i//3*250;c.paste(Image.open(p).resize((400,250)),(x,y));ImageDraw.Draw(c).text((x+7,y+8),p.parts[1],fill='black')
c.save('/tmp/atlas-grid.jpg',quality=90)
