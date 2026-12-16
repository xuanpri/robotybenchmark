"""Render an orthographic map using static room geometry only."""

import json
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont


def main():
    source, output = map(Path, sys.argv[1:3])
    room = json.loads(source.read_text())["room"]
    scale, margin = 28, 36
    width, depth = room["width"], room["depth"]
    canvas = Image.new("RGB", (width * scale + 2 * margin, depth * scale + 2 * margin), "#f4f6f8")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)

    def point(x, z):
        return margin + x * scale, margin + z * scale

    draw.rectangle((point(0, 0), point(width, depth)), fill="#fdfbf3")
    for x in range(0, width + 1, 2):
        draw.line((point(x, 0), point(x, depth)), fill="#deded5")
    for z in range(0, depth + 1, 2):
        draw.line((point(0, z), point(width, z)), fill="#deded5")
    for wall in room["walls"]:
        west, north, east, south = wall["box"]
        draw.rectangle((point(west, north), point(east, south)), fill="#414e60")

    for key, label, color in (("spawn", "ENTRANCE", "#13688c"), ("exit", "EXIT", "#147544")):
        x, y = point(*room[key])
        draw.ellipse((x - 5, y - 5, x + 5, y + 5), fill=color)
        draw.text((x, y + 13), label, fill=color, font=font, anchor="mt")

    cx = canvas.width / 2
    cy = canvas.height / 2
    for pos, direction in (((cx, 15), "N"), ((canvas.width - 17, cy), "E"),
                           ((cx, canvas.height - 15), "S"), ((17, cy), "W")):
        draw.text(pos, direction, font=font, fill="#2a3746", anchor="mm")
    output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output, optimize=True)


if __name__ == "__main__":
    main()
