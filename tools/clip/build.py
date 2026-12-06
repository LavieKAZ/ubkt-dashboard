"""Dựng một clip: python tools/clip/build.py <module cảnh> <hàm clip> <tên tệp mp4> [mã cảnh cần dựng lại ...]
Ví dụ: python tools/clip/build.py scenes_vpdu clip1 Clip-1-Them-nhiem-vu.mp4
Biến môi trường: CLIP_AUDIO (thư mục mp3), CLIP_SCRIPT (tệp lời đọc), CLIP_WORK (thư mục làm việc, mặc định tools/clip/work)."""
import importlib, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import render_scene, LEAD, WORK, ffmpeg_exe

mod, fn, name, *only = sys.argv[1:]
scenes = getattr(importlib.import_module(mod), fn)()
out = WORK / "out"; out.mkdir(parents=True, exist_ok=True)
FF = ffmpeg_exe(); AUDIO = os.environ["CLIP_AUDIO"]
prev = None
for s in scenes:
    f = str(out / f"{s.id}.mp4"); t = time.time()
    if not only or s.id in only or not os.path.exists(f):
        prev = render_scene(s, f, prev); print(s.id, round(s.dur, 2), "giây, dựng trong", round(time.time() - t, 1), flush=True)
    else:
        prev = s.render(s.dur - 1 / 30)
for s in scenes:   # tiếng: đệm LEAD ở đầu, kéo dài bằng cảnh
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", os.path.join(AUDIO, f"{s.id}.mp3"), "-af",
                    f"adelay={int(LEAD * 1000)}:all=1,apad,atrim=0:{s.dur:.3f},aresample=48000", "-ac", "2",
                    "-c:a", "aac", "-b:a", "192k", str(out / f"{s.id}.m4a")], check=True)
tag = fn
for kind, ext in (("v", "mp4"), ("a", "m4a")):
    with open(out / f"{kind}_{tag}.txt", "w", encoding="utf-8") as fh:
        for s in scenes: fh.write(f"file '{(out / (s.id + '.' + ext)).as_posix()}'\n")
subprocess.run([FF, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / f"v_{tag}.txt"), "-c", "copy", str(out / f"v_{tag}.mp4")], check=True)
subprocess.run([FF, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / f"a_{tag}.txt"), "-c:a", "aac", "-b:a", "192k", str(out / f"a_{tag}.m4a")], check=True)
subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(out / f"v_{tag}.mp4"), "-i", str(out / f"a_{tag}.m4a"), "-map", "0:v", "-map", "1:a",
                "-c", "copy", "-shortest", "-movflags", "+faststart", str(out / name)], check=True)
print("Xong:", out / name)
