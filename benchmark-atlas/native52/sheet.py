from PIL import Image,ImageDraw
from pathlib import Path
import sys
g=sys.argv[1]
ids=list(map(int,sys.argv[2:])) or list(range(1,53))
out=Image.new('RGB',(4*288,180*((len(ids)+3)//4)))
for i,s in enumerate(ids):
 p=Path(f'baseline/{s:02}/full0.png' if g=='base' else f'frames/{s:02}/{g}/0/1.png')
 if p.exists():
  x=288*(i%4);y=180*(i//4)
  out.paste(Image.open(p).resize((288,180)),(x,y))
  ImageDraw.Draw(out).text((x,y),str(s),fill='white',stroke_width=2,stroke_fill='black')
out.save('/tmp/native-sheet.jpg',quality=90)
