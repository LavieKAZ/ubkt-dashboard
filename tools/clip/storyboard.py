"""Xuất ảnh minh họa từng đoạn lời đọc (trước khi có tiếng): python storyboard.py scenes_5_6 clip5 <thư mục ra>."""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pathlib import Path
mod, fn, out = sys.argv[1:4]
out = Path(out); out.mkdir(parents=True, exist_ok=True)
for s in getattr(importlib.import_module(mod), fn)():
    marks = sorted({h["t0"] for h in s.hl}) or [s.dur * 0.6]
    picks = [min(s.dur - .05, t + 1.0) for t in marks]
    if len(picks) > 3: picks = [picks[0], picks[len(picks) // 2], picks[-1]]
    if s.kind == "title" or not s.hl: picks = [s.dur - .1]
    for k, t in enumerate(picks):
        s.render(t).save(out / f"{s.id}{'abc'[k] if len(picks) > 1 else ''}.jpg", quality=88)
    print(s.id, round(s.dur, 1), "giây ước tính,", len(picks), "ảnh", flush=True)
