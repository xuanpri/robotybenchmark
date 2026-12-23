"""Assemble paper figures rendered by tools/figures.mjs, with no synthetic imagery."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

base = Path(__file__).resolve().parents[1] / "evidence"
families = [
    ("oven", "Oven Timing"), ("conveyor", "Conveyor Sorting"),
    ("train", "Train Transfer"), ("dock", "Tidal Dock"),
    ("rotary", "Rotary Assembly"), ("green", "Greenhouse Irrigation"),
    ("wheel", "Ferris Wheel Boarding"), ("clean", "Cleaning Robot"),
    ("fire", "Fire Escape"), ("ball", "Hidden Ball Dynamics"),
]
width, margin, gap = 2000, 46, 16
cell = (width - 2 * margin - 4 * gap) // 5
height = round(cell * 800 / 1280)
sheet = Image.new("RGB", (width, 788), "#f5f4eb")
draw = ImageDraw.Draw(sheet)
serif = ImageFont.truetype("DejaVuSerif.ttf", 48)
label = ImageFont.truetype("DejaVuSans.ttf", 20)
mono = ImageFont.truetype("DejaVuSansMono.ttf", 17)
draw.text((margin, 23), "Out of View", font=serif, fill="#243f39")
draw.text((margin, 91), "TASK ATLAS   /   TEN INTERACTIVE ENVIRONMENTS", font=mono, fill="#40665a")
draw.line((margin, 121, width-margin, 121), fill="#99af9f", width=2)
pages = []
for index, (family, name) in enumerate(families):
    x = margin + (index % 5) * (cell + gap)
    y = 146 + (index // 5) * 308
    with Image.open(base / "levels" / (family + "-2") / "cover.png") as cover:
        sheet.paste(cover.convert("RGB").resize((cell, height), Image.Resampling.LANCZOS), (x, y))
    draw.text((x, y + height + 12), f"{index+1:02}", font=mono, fill="#9c5a33")
    draw.text((x+36, y + height + 9), name, font=label, fill="#243f39")
    for level in (1, 2):
        with Image.open(base / "levels" / f"{family}-{level}" / "figure.png") as figure:
            pages.append(figure.convert("RGB"))
sheet.save(base / "overview.jpg", quality=94)
pages[0].save(base / "task-plates.pdf", append_images=pages[1:], save_all=True, resolution=180,
              title="Out of View — Task Atlas", quality=94)
