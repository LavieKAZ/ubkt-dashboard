"""Xem trước khung hình trước khi dựng: python tools/clip/preview.py scenes_vpdu clip1 1-04@7 1-04@-1 ...
(@-1 = 1 giây trước khi hết cảnh). Kết quả: work/preview.jpg (lưới 2 cột)."""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from engine import WORK
mod, fn, *picks = sys.argv[1:]
sc = {s.id: s for s in getattr(importlib.import_module(mod), fn)()}
ims = []
for p in picks:
    sid, t = p.split("@"); t = float(t); s = sc[sid]
    ims.append(s.render(t if t >= 0 else s.dur + t))
W, H = 960, 540; rows = (len(ims) + 1) // 2
sheet = Image.new("RGB", (W * 2, H * rows), "white")
for k, im in enumerate(ims): sheet.paste(im.resize((W, H)), ((k % 2) * W, (k // 2) * H))
sheet.save(WORK / "preview.jpg", quality=85); print(WORK / "preview.jpg", {i: round(s.dur, 2) for i, s in sc.items()})
