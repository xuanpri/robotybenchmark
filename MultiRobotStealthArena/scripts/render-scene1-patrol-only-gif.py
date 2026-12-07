"""Make a player-free Scene 1 GIF from the existing Three.js replay render."""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SOURCE = Path("results/scene-variants/all-30-gifs/SUCCESS-scene-1-text-overhead-run-001.gif")
OUT = Path("results/scene-variants/scene-1/scene-1-patrol-only.gif")
FPS, SECONDS = 10, 18
frames=[]
source=Image.open(SOURCE)
try:
    while True:
        frames.append(cv2.cvtColor(np.asarray(source.convert("RGB")),cv2.COLOR_RGB2BGR))
        source.seek(len(frames))
except EOFError:
    pass
if len(frames)<2:
    raise RuntimeError("Source Three.js replay does not contain an animation")

# The screenshots are already rendered by the same Three.js replay pipeline as
# Scenes 2–4, including the wall-clipped red vision cone. Locate only the teal
# player within the arena, then restore those pixels from the temporal median.
player_masks=[]
robot_masks=[]
for bgr in frames:
    hsv=cv2.cvtColor(bgr,cv2.COLOR_BGR2HSV)
    teal=cv2.inRange(hsv,np.array([80,75,45]),np.array([105,255,255]))
    teal[:40,:]=0;teal[493:,:]=0
    count,labels,stats,centroids=cv2.connectedComponentsWithStats(teal)
    mask=np.zeros(teal.shape,dtype=np.uint8)
    candidates=[i for i in range(1,count) if 25<=stats[i,cv2.CC_STAT_AREA]<=3000]
    if candidates:
        idx=max(candidates,key=lambda i:stats[i,cv2.CC_STAT_AREA])
        x,y=centroids[idx]
        cv2.ellipse(mask,(round(x),round(y)),(20,25),0,0,360,255,-1)
        mask=cv2.bitwise_or(mask,teal)
    r1=cv2.inRange(hsv,np.array([0,95,35]),np.array([14,255,255]))
    r2=cv2.inRange(hsv,np.array([168,95,35]),np.array([180,255,255]))
    red=cv2.bitwise_or(r1,r2)
    mask[red>0]=0
    player_masks.append(mask>0)
    robot_masks.append(red>0)

stack=np.stack(frames)
mask_stack=np.stack(player_masks)
background=np.median(stack,axis=0).astype(np.uint8)
cleaned=[]
for i,bgr in enumerate(frames):
    frame=bgr.copy()
    mask=player_masks[i]
    frame[mask]=background[mask]
    frame[robot_masks[i]]=bgr[robot_masks[i]]
    rgb=cv2.cvtColor(frame,cv2.COLOR_BGR2RGB)
    cleaned.append(Image.fromarray(rgb))

font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
output=[]
for tick in range(FPS*SECONDS):
    index=round(tick/(FPS*SECONDS-1)*(len(cleaned)-1))
    canvas=cleaned[index].copy()
    draw=ImageDraw.Draw(canvas)
    draw.rectangle((0,0,960,40),fill='#131a20')
    draw.text((22,11),'Scene survey',font=bold,fill='#f2f3f4')
    draw.text((300,12),'SCENE 1 / N1 / simulation time',font=font,fill='#d1d5d8')
    draw.text((878,12),f'{tick/FPS:04.1f} s',font=font,fill='#d1d5d8')
    draw.rectangle((0,493,960,540),fill='#131a20')
    draw.text((22,508),'R1  ·  fixed patrol  ·  wall-clipped vision  ·  no player',font=font,fill='#e8ecee')
    output.append(canvas)

OUT.parent.mkdir(parents=True,exist_ok=True)
palette=output[0].quantize(colors=224,method=Image.Quantize.MEDIANCUT)
output=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in output]
output[0].save(OUT,save_all=True,append_images=output[1:],duration=100,loop=0,optimize=False,disposal=2)
print(f"{OUT}: {len(output)} frames from {len(frames)} Three.js replay frames, {FPS} fps, 960x540")
