"""Contact sheet: tiles stills (or frames of a video) into one image with frame labels, plus a near-white measure per tile.
  python3 tools/sheet.py out/kf/*.png --cols 4 --width 1600 --out out/sheet.jpg [--labels labels.json]
  python3 tools/sheet.py video.mp4 --every 30 --cols 8 --out out/video_sheet.jpg
Near-white = share of pixels with L* > 95 (CIELAB, D65). Rule 4.6 of shorts/bridge/RULES.md: every bright frame stays under 35 %.
labels.json: {"<file stem>": "text"} printed under each tile."""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def lstar(img):
    a = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    Y = lin @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    f = np.where(Y > 0.008856, np.cbrt(Y), 7.787 * Y + 16 / 116)
    return 116 * f - 16

def near_white(img):
    return float((lstar(img) > 95).mean())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--width", type=int, default=1600)
    ap.add_argument("--out", required=True)
    ap.add_argument("--every", type=int, default=30, help="video: one frame every N")
    ap.add_argument("--labels")
    ap.add_argument("--report", help="write the near-white measures as JSON here")
    a = ap.parse_args()
    files = a.inputs
    tmp = None
    if len(files) == 1 and files[0].lower().endswith((".mp4", ".mov", ".webm")):
        tmp = tempfile.mkdtemp()
        subprocess.run(["ffmpeg", "-v", "error", "-i", files[0], "-vf", f"select='not(mod(n\\,{a.every}))'", "-vsync", "vfr", os.path.join(tmp, "f%04d.png")], check=True)
        files = sorted(os.path.join(tmp, f) for f in os.listdir(tmp))
    labels = json.load(open(a.labels)) if a.labels else {}
    ims = [Image.open(f).convert("RGB") for f in files]
    tw = a.width // a.cols; th = int(tw * ims[0].height / ims[0].width); lab = 34
    rows = (len(ims) + a.cols - 1) // a.cols
    sheet = Image.new("RGB", (tw * a.cols, rows * (th + lab)), (24, 22, 30))
    d = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype("DejaVuSans-Bold.ttf", 15)
    except Exception: font = ImageFont.load_default()
    rep = {}
    for i, (f, im) in enumerate(zip(files, ims)):
        nw = near_white(im); stem = os.path.splitext(os.path.basename(f))[0]; rep[stem] = round(nw, 4)
        x, y = (i % a.cols) * tw, (i // a.cols) * (th + lab)
        sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
        txt = f"{stem}  white {nw*100:.1f}%" + (f"  {labels[stem]}" if stem in labels else "")
        d.text((x + 6, y + th + 6), txt[:64], fill=(255, 120, 120) if nw > 0.35 else (235, 235, 235), font=font)
    sheet.save(a.out, quality=90)
    worst = max(rep.items(), key=lambda kv: kv[1])
    print(f"sheet {a.out}: {len(ims)} tiles; near-white worst {worst[0]} {worst[1]*100:.1f}% (limit 35%) → {'PASS' if worst[1] < 0.35 else 'FAIL'}")
    if a.report: json.dump(rep, open(a.report, "w"), indent=1)

if __name__ == "__main__":
    main()
