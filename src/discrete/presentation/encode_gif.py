"""Encode browser-rendered PNG frames into a compact looping GIF."""
import sys
from pathlib import Path
from PIL import Image

src,out,duration=sys.argv[1],sys.argv[2],int(sys.argv[3])
frames=[Image.open(p).convert('RGB') for p in sorted(Path(src).glob('*.png'))]
if not frames:raise SystemExit('no frames')
palette=frames[0].quantize(colors=224,method=Image.Quantize.MEDIANCUT)
encoded=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
encoded[0].save(out,save_all=True,append_images=encoded[1:],duration=duration,loop=0,optimize=True,disposal=2)
