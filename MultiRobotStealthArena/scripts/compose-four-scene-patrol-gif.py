"""Build a synchronized 2x2 patrol montage from the existing local scene renders."""
from pathlib import Path
import json
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path("results/scene-variants")
OUT = ROOT / "four-scenes-robot-patrol.gif"
FPS, DURATION = 10, 18
PANE_W, PANE_H, HEADER = 480, 270, 22
scene1_path = ROOT / "scene-1" / "scene-1-patrol-only.gif"
scene1 = Image.open(scene1_path)
scene1_frames = []
try:
    while True:
        scene1_frames.append(scene1.convert("RGB").copy())
        scene1.seek(len(scene1_frames))
except EOFError:
    pass

videos = []
for scene, filename in [
    (2, "scene-2/scene-2-robot-motion.mp4"),
    (3, "scene-3/scene-3-robot-motion.mp4"),
    (4, "scene-4/scene-4-random-patrol.mp4"),
]:
    cap = cv2.VideoCapture(str(ROOT / filename))
    source_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    stride = max(1, round(source_fps / FPS))
    frames = []
    tick = 0
    source_index = 0
    while tick < FPS * DURATION:
        ok, bgr = cap.read()
        if not ok:
            break
        if source_index % stride == 0:
            rgb = cv2.cvtColor(cv2.resize(bgr, (PANE_W, PANE_H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
            frames.append(Image.fromarray(rgb))
            tick += 1
        source_index += 1
    cap.release()
    if not frames:
        raise RuntimeError(f"No video frames decoded for scene {scene}")
    videos.append(frames)

font = ImageFont.load_default()
frames = []
for i in range(FPS * DURATION):
    canvas = Image.new("RGB", (PANE_W * 2, (PANE_H + HEADER) * 2), "#20232a")
    draw = ImageDraw.Draw(canvas)
    entries = [
        ("Scene 1 | Single-robot patrol demo", scene1_frames[i % len(scene1_frames)]),
        ("Scene 2 | Robot patrol demo", videos[0][min(i, len(videos[0]) - 1)]),
        ("Scene 3 | Two-robot patrol demo", videos[1][min(i, len(videos[1]) - 1)]),
        ("Scene 4 | Random-patrol demo", videos[2][min(i, len(videos[2]) - 1)]),
    ]
    for j, (label, image) in enumerate(entries):
        x, y = (j % 2) * PANE_W, (j // 2) * (PANE_H + HEADER)
        draw.rectangle((x, y, x + PANE_W, y + HEADER), fill="#10151b")
        draw.text((x + 8, y + 6), label, fill="white", font=font)
        image = ImageOps.contain(image, (PANE_W, PANE_H), method=Image.Resampling.LANCZOS)
        canvas.paste(image, (x + (PANE_W-image.width)//2, y + HEADER + (PANE_H-image.height)//2))
    frames.append(canvas)

palette = frames[0].quantize(colors=224, method=Image.Quantize.MEDIANCUT)
frames = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
frames[0].save(
    OUT,
    save_all=True,
    append_images=frames[1:],
    duration=100,
    loop=0,
    optimize=False,
    disposal=2,
)
metadata = {
    "layout": "2x2 synchronized montage",
    "fps": FPS,
    "duration_seconds": DURATION,
    "size": [PANE_W * 2, (PANE_H + HEADER) * 2],
    "sources": {
        "scene1": str(scene1_path),
        "scene2": "scene-2/scene-2-robot-motion.mp4",
        "scene3": "scene-3/scene-3-robot-motion.mp4",
        "scene4": "scene-4/scene-4-random-patrol.mp4",
    },
    "scene1_note": "Uses frames from a Scene 1 experiment replay rendered by the same Three.js pipeline as Scenes 2–4; the teal player is removed while the robot and wall-clipped vision cone remain.",
}
OUT.with_suffix(".gif.json").write_text(json.dumps(metadata, indent=2) + "\n")
print(f"{OUT}: {len(frames)} frames, {FPS} fps, {PANE_W * 2}x{(PANE_H + HEADER) * 2}")
