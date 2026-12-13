import json
import sys
from pathlib import Path
from shutil import copyfile

from PIL import Image


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python scripts/encode-replay.py <frames directory> <output directory>")
    frame_dir, output = map(Path, sys.argv[1:])
    manifest = json.loads((frame_dir / "timeline.json").read_text())
    assets = manifest["frames"]
    frames = [Image.open(frame_dir / entry["path"]).convert("RGB") for entry in assets]

    # Build one palette from the opening and the full escape. This avoids palette flicker across frames.
    samples = [frames[index] for index in [2, 6, 10, 14, 16, 18, 23, 30]]
    sheet = Image.new("RGB", (576 * 2, 319 * 4))
    for index, frame in enumerate(samples):
        sheet.paste(frame.resize((576, 319)), ((index % 2) * 576, (index // 2) * 319))
    palette = sheet.quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    indexed = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]

    output.mkdir(parents=True, exist_ok=True)
    frames[2].save(output / "04-ignition-r2.png", optimize=True)
    copyfile(frame_dir / "smoke-failure.png", output / "05-smoke-limit-failure.png")
    indexed[0].save(
        output / "fire-smoke-escape-dual-view.gif",
        save_all=True,
        append_images=indexed[1:],
        duration=[entry["duration"] for entry in assets],
        loop=0,
        optimize=True,
    )


if __name__ == "__main__":
    main()
