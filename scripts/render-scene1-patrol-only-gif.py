"""Build a player-free Scene 1 patrol clip from frames made by the Three.js renderer."""
import glob
import math
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SOURCE = Path("results/hybrid-A-N1-known-run-001")
OUT = Path("results/scene-variants/scene-1/scene-1-patrol-only.gif")
FPS, SECONDS = 10, 18
W, H, BAR = 960, 540, 36
paths = sorted(glob.glob(str(SOURCE / "decision-*.png")), key=lambda p:int(Path(p).stem.split('-')[-1]))
if len(paths) < 2:
    raise RuntimeError("Need multiple captured Three.js frames for Scene 1")
images = [cv2.imread(p) for p in paths]
if any(im is None for im in images):
    raise RuntimeError("Could not read a Scene 1 Three.js capture")
if any(im.shape != images[0].shape for im in images):
    raise RuntimeError("Scene 1 capture dimensions differ")

# Remove the teal player from the real captures; retain each original frame so
# the robot is never duplicated by cross-fading between different positions.
cleaned = []
kernel = np.ones((13,13),np.uint8)
for bgr in images:
    hsv = cv2.cvtColor(bgr,cv2.COLOR_BGR2HSV)
    teal = cv2.inRange(hsv,np.array([75,70,40]),np.array([105,255,255]))
    teal = cv2.dilate(teal,kernel,iterations=1)
    restored = cv2.inpaint(bgr,teal,8,cv2.INPAINT_TELEA)
    rgb = cv2.cvtColor(cv2.resize(restored,(W,H-BAR*2),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)
    cleaned.append(Image.fromarray(rgb))

font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
frames=[]
for tick in range(FPS*SECONDS):
    p=tick/(FPS*SECONDS-1)*(len(cleaned)-1)
    index=min(round(p),len(cleaned)-1)
    arena=cleaned[index]
    canvas=Image.new('RGB',(W,H),'#20232a')
    canvas.paste(arena,(0,BAR))
    draw=ImageDraw.Draw(canvas)
    draw.rectangle((0,0,W,BAR),fill='#131a20')
    draw.text((22,10),'Scene survey',font=bold,fill='#f2f3f4')
    draw.text((300,11),'SCENE 1 / N1 / simulation time',font=font,fill='#d1d5d8')
    draw.text((878,11),f'{tick/FPS:04.1f} s',font=font,fill='#d1d5d8')
    draw.rectangle((0,H-BAR,W,H),fill='#131a20')
    draw.text((22,H-BAR+10),'R1  ·  fixed patrol  ·  wall-clipped vision  ·  no player',font=font,fill='#e8ecee')
    frames.append(canvas)

OUT.parent.mkdir(parents=True,exist_ok=True)
palette=frames[0].quantize(colors=224,method=Image.Quantize.MEDIANCUT)
frames=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
frames[0].save(OUT,save_all=True,append_images=frames[1:],duration=100,loop=0,optimize=False,disposal=2)
print(f'{OUT}: {len(frames)} frames from {len(images)} original Three.js captures, {FPS} fps, {W}x{H}')
