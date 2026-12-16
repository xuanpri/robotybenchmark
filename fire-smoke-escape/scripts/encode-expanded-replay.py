import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


WIDTH, HEIGHT = 1320, 591
BACKGROUND = "#111a1e"
PANEL = "#19272c"
BORDER = "#354b51"
TEXT = "#eef5ef"
MUTED = "#a9bfc3"
CYAN = "#91e4ed"
AMBER = "#ffbd88"
GREEN = "#b0e5b6"
FONT_DIR = Path("/usr/share/fonts/truetype")
TITLE = ImageFont.truetype(str(FONT_DIR / "dejavu/DejaVuSans-Bold.ttf"), 30)
LABEL = ImageFont.truetype(str(FONT_DIR / "dejavu/DejaVuSansMono-Bold.ttf"), 14)
SMALL = ImageFont.truetype(str(FONT_DIR / "dejavu/DejaVuSansMono.ttf"), 12)
ACTION = {
    "MOVE_FORWARD": "MOVE FORWARD",
    "TURN_LEFT": "TURN LEFT",
    "TURN_RIGHT": "TURN RIGHT",
    "WAIT": "WAIT",
}


def image_panel(canvas, draw, source, rect, title, badge, badge_color):
    x, y, w, h = rect
    draw.rounded_rectangle((x, y, x + w, y + h), radius=7, fill=PANEL, outline=BORDER)
    draw.text((x + 13, y + 18), title, fill=TEXT, font=LABEL, anchor="lm")
    draw.text((x + w - 13, y + 18), badge, fill=badge_color, font=SMALL, anchor="rm")
    with Image.open(source) as raw:
        view = raw.convert("RGB")
        view.thumbnail((w - 2, h - 38), Image.Resampling.LANCZOS)
        canvas.paste(view, (x + (w - view.width) // 2, y + 37))
    draw.line((x + 1, y + 36, x + w - 1, y + 36), fill=BORDER)


def compose(frame_dir, replay, frame):
    canvas = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    events = replay["events"]
    end = events[-1]["step"]
    reading = frame["reading"]
    step = reading["step"]
    escaped = reading["outcome"] == "escaped"

    draw.text((22, 30), "FIRE ESCAPE", fill=TEXT, font=TITLE, anchor="lm")
    draw.text((248, 31), replay["layout"].upper(), fill=MUTED, font=LABEL, anchor="lm")
    draw.rounded_rectangle((1166, 15, 1298, 46), radius=5, fill="#29423f" if escaped else "#25383f")
    draw.text((1232, 30), f"STEP {step:02d} / {end}", fill=GREEN if escaped else CYAN, font=LABEL, anchor="mm")

    action = ACTION.get(frame.get("action"), "AT SPAWN")
    image_panel(canvas, draw, frame_dir / frame["paths"][0], (21, 61, 652, 468), "FIRST PERSON",
                f"{action}  ·  {reading['heading']}", CYAN)
    result = f"ESCAPED VIA B  ·  PEAK {replay['peakPpm']} PPM"
    image_panel(canvas, draw, frame_dir / frame["paths"][1], (683, 61, 616, 468), "3D SMOKE OVERVIEW",
                result if escaped else "SHARED PPM COLOR SCALE", GREEN if escaped else AMBER)

    left, right = 39, 1279
    y = 548
    draw.line((left, y, right, y), fill=BORDER, width=2)
    draw.line((left, y, left + (right - left) * step / end, y), fill=CYAN, width=2)
    for event in events:
        event_step = event["step"]
        x = left + (right - left) * event_step / end
        active = event_step <= step
        route_event = event["label"] in {"START", "PASS", "REACH JUNCTION", "TURN TO B"}
        color = (GREEN if event_step == end else CYAN if route_event else AMBER) if active else "#5d7477"
        radius = 4 if active else 3
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)
        align = "lm" if event_step == 0 else "rm" if event_step == end else "mm"
        draw.text((x, 572), f"{event_step:02d}  {event['label']}", fill=TEXT if active else MUTED, font=SMALL, anchor=align)
    return canvas


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python scripts/encode-expanded-replay.py <frames directory> <output.gif>")
    frame_dir, output = map(Path, sys.argv[1:])
    replay = json.loads((frame_dir / "expanded-timeline.json").read_text())
    source_frames = replay["frames"]
    frames = [compose(frame_dir, replay, frame) for frame in source_frames]
    palette_sheet = Image.new("RGB", (550 * 3, 246 * 3))
    for index in range(9):
        frame = frames[round(index * (len(frames) - 1) / 8)]
        palette_sheet.paste(frame.resize((550, 246), Image.Resampling.LANCZOS),
                            ((index % 3) * 550, (index // 3) * 246))
    palette = palette_sheet.quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    indexed = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
    event_steps = {event["step"] for event in replay["events"]}
    durations = []
    for frame in source_frames:
        step = frame["reading"]["step"]
        if step == 0:
            duration = 900
        elif step == len(frames) - 1:
            duration = 2100
        elif step in event_steps:
            duration = 640
        elif frame["action"] in {"TURN_LEFT", "TURN_RIGHT"}:
            duration = 480
        else:
            duration = 290
        durations.append(duration)
    output.parent.mkdir(parents=True, exist_ok=True)
    indexed[0].save(output, save_all=True, append_images=indexed[1:], duration=durations, loop=0, optimize=True)
    print(f"{len(frames)} frames, {sum(durations) / 1000:.2f}s")


if __name__ == "__main__":
    main()
