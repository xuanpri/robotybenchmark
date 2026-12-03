"""Synchronize two replay MP4s into a side-by-side looping GIF."""
import sys
from pathlib import Path

import cv2
from PIL import Image, ImageDraw, ImageFont


left_path, right_path, output_path = map(Path, sys.argv[1:4])
target_fps = int(sys.argv[4]) if len(sys.argv) > 4 else 10
pane_width = int(sys.argv[5]) if len(sys.argv) > 5 else 640

left = cv2.VideoCapture(str(left_path))
right = cv2.VideoCapture(str(right_path))
source_fps = min(left.get(cv2.CAP_PROP_FPS), right.get(cv2.CAP_PROP_FPS))
stride = max(1, round(source_fps / target_fps))
frames = []
index = 0

while True:
    left_ok, left_bgr = left.read()
    right_ok, right_bgr = right.read()
    if not left_ok or not right_ok:
        break
    if index % stride == 0:
        height = round(left_bgr.shape[0] * pane_width / left_bgr.shape[1])
        left_rgb = cv2.cvtColor(
            cv2.resize(left_bgr, (pane_width, height), interpolation=cv2.INTER_AREA),
            cv2.COLOR_BGR2RGB,
        )
        right_rgb = cv2.cvtColor(
            cv2.resize(right_bgr, (pane_width, height), interpolation=cv2.INTER_AREA),
            cv2.COLOR_BGR2RGB,
        )
        canvas = Image.new("RGB", (pane_width * 2, height), "#22242d")
        canvas.paste(Image.fromarray(left_rgb), (0, 0))
        canvas.paste(Image.fromarray(right_rgb), (pane_width, 0))
        draw = ImageDraw.Draw(canvas)
        draw.rectangle((pane_width - 2, 0, pane_width + 2, height), fill="#ffffff")
        draw.rectangle((0, 0, 230, 34), fill="#131a20")
        draw.rectangle((pane_width, 0, pane_width + 230, 34), fill="#131a20")
        draw.text((12, 8), "FIRST-PERSON", fill="white", font=ImageFont.load_default())
        draw.text((pane_width + 12, 8), "OMNISCIENT", fill="white", font=ImageFont.load_default())
        frames.append(canvas)
    index += 1

left.release()
right.release()
if not frames:
    raise SystemExit("no synchronized frames")

palette = frames[0].quantize(colors=224, method=Image.Quantize.MEDIANCUT)
encoded = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
encoded[0].save(
    output_path,
    save_all=True,
    append_images=encoded[1:],
    duration=round(1000 / target_fps),
    loop=0,
    optimize=True,
    disposal=2,
)
print(f"{output_path}: {len(encoded)} frames, {target_fps} fps, {encoded[0].size[0]}x{encoded[0].size[1]}")
