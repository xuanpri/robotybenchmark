"""Convert a rendered replay MP4 into a compact, looping presentation GIF."""
import sys
from pathlib import Path

import cv2
from PIL import Image

source, output = map(Path, sys.argv[1:3])
target_fps = int(sys.argv[3]) if len(sys.argv) > 3 else 10
target_width = int(sys.argv[4]) if len(sys.argv) > 4 else 960
cap = cv2.VideoCapture(str(source))
source_fps = cap.get(cv2.CAP_PROP_FPS)
stride = max(1, round(source_fps / target_fps))
frames = []
index = 0
while True:
    ok, bgr = cap.read()
    if not ok:
        break
    if index % stride == 0:
        height, width = bgr.shape[:2]
        resized = cv2.resize(bgr, (target_width, round(height * target_width / width)), interpolation=cv2.INTER_AREA)
        frames.append(Image.fromarray(cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)))
    index += 1
cap.release()
if not frames:
    raise SystemExit("no frames")
palette = frames[0].quantize(colors=224, method=Image.Quantize.MEDIANCUT)
encoded = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
encoded[0].save(output, save_all=True, append_images=encoded[1:], duration=round(1000 / target_fps), loop=0, optimize=True, disposal=2)
print(f"{output}: {len(encoded)} frames, {target_fps} fps, {encoded[0].size[0]}x{encoded[0].size[1]}")
