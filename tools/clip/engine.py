"""Bộ dựng motion: ảnh chụp giao diện + camera + con trỏ + khoanh vùng + nhãn bước."""
import json, math, os, re, subprocess
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1920, 1080, 30
KIT = Path(__file__).resolve().parent
REPO = KIT.parent.parent
WORK = Path(os.environ.get("CLIP_WORK", KIT / "work"))          # ảnh chụp, video tạm
SHOTS = str(WORK / "shots")
META = json.load(open(f"{SHOTS}/meta.json", encoding="utf-8")) if os.path.exists(f"{SHOTS}/meta.json") else {}
FD = str(KIT / "fonts") + os.sep
LOGO = str(REPO / "assets" / "ubkt-logo.20261205.png")

def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"

def media_duration(path):
    """Độ dài tệp âm thanh (giây), không cần ffprobe."""
    out = subprocess.run([ffmpeg_exe(), "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)
BLUE = (37, 99, 235); NAVY = (17, 45, 78); INK = (15, 23, 42); MUTED = (100, 116, 139)
BORDER = (226, 232, 240); PAGE = (245, 247, 250); WHITE = (255, 255, 255)
LEAD = 0.35; TAIL = 0.45; XFADE = 0.3
ACCENT = (245, 158, 11)   # cam: màu khung chú ý

@lru_cache(maxsize=64)
def font(w, size):
    return ImageFont.truetype(FD + {"r": "Inter-Regular.otf", "m": "Inter-Medium.otf", "s": "Inter-SemiBold.otf", "b": "Inter-Bold.otf"}[w], size)

@lru_cache(maxsize=24)
def shot(name):
    return Image.open(f"{SHOTS}/{name}.jpg").convert("RGB")

def frames_of(seq):
    return META[seq]["frames"]

def box(shotname, key):
    return META[shotname]["boxes"][key]

def ease(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)

def interp_keys(keys, t):
    """keys: [(t, *vals)] -> giá trị nội suy mượt."""
    if not keys: return None
    if t <= keys[0][0]: return keys[0][1:]
    for (t0, *a), (t1, *b) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            k = ease((t - t0) / max(1e-6, t1 - t0))
            return tuple(x + (y - x) * k for x, y in zip(a, b))
    return keys[-1][1:]

def rrect(d, xy, r, **kw):
    d.rounded_rectangle([round(v) for v in xy], radius=r, **kw)

def fade(t, t0, t1, f=0.25):
    if t < t0 or t > t1: return 0.0
    return min(1.0, (t - t0) / f, (t1 - t) / f)

def wrap(text, fnt, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if fnt.getlength(test) <= maxw: cur = test
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

class Scene:
    def __init__(self, sid, dur, text=""):
        self.id, self.audio_dur, self.text = sid, dur, text
        self.dur = LEAD + dur + TAIL
        self.base, self.cam, self.cursor, self.clicks = [], [], [], []
        self.hl, self.callouts, self.dropdowns, self.notices = [], [], [], []
        self.step = None; self.kind = "ui"; self.title = None; self.deflist = None

    def T(self, phrase, offset=0.0):
        """Thời điểm (ước lượng) đọc tới cụm từ, tính theo vị trí ký tự."""
        i = self.text.find(phrase)
        if i < 0: raise ValueError(f"{self.id}: không thấy '{phrase}'")
        return LEAD + self.audio_dur * i / max(1, len(self.text)) + offset

    # ---------- dựng ----------
    def base_image(self, t):
        cur = None
        for it in self.base:
            if it["t"] <= t: cur = it
        if cur is None: cur = self.base[0]
        if "seq" in cur:
            fr = frames_of(cur["seq"])
            k = (t - cur["t"]) / max(1e-6, cur["t1"] - cur["t"])
            idx = min(len(fr) - 1, max(0, int(k * (len(fr) - 1) + 0.5)))
            return shot(fr[idx])
        return shot(cur["shot"])

    def draw_dropdowns(self, img, t):
        act = [dd for dd in self.dropdowns if dd["t0"] <= t <= dd["t1"]]
        if not act: return img
        img = img.copy(); d = ImageDraw.Draw(img, "RGBA")
        for dd in act:
            x, y, w, h = dd["box"]; opts = dd["options"]; rowh = 40
            a = fade(t, dd["t0"], dd["t1"], 0.15)
            hi = None
            for tt, idx in dd["hi"]:
                if t >= tt: hi = idx
            top = y + h + 4; ph = rowh * len(opts) + 12
            rrect(d, (x + 2, top + 4, x + w + 2, top + ph + 4), 10, fill=(15, 23, 42, int(30 * a)))
            rrect(d, (x, top, x + w, top + ph), 10, fill=(255, 255, 255, int(255 * a)), outline=(203, 213, 225, int(255 * a)), width=1)
            for i, o in enumerate(opts):
                ry = top + 6 + i * rowh
                if i == hi:
                    rrect(d, (x + 6, ry, x + w - 6, ry + rowh - 2), 7, fill=(232, 239, 251, int(255 * a)))
                col = BLUE if i == hi else INK
                d.text((x + 16, ry + rowh / 2 - 1), o, font=font("m" if i == hi else "r", 17), fill=col + (int(255 * a),), anchor="lm")
        return img

    def camera(self, t):
        v = interp_keys(self.cam, t) if self.cam else (1.0, W / 2, H / 2)
        s, cx, cy = v
        vw, vh = W / s, H / s
        cx = min(max(cx, vw / 2), W - vw / 2); cy = min(max(cy, vh / 2), H - vh / 2)
        return s, cx - vw / 2, cy - vh / 2

    def to_screen(self, cam, x, y):
        s, ox, oy = cam
        return (x - ox) * s, (y - oy) * s

    def render(self, t):
        if self.kind != "ui":
            return self.render_title(t)
        img = self.draw_dropdowns(self.base_image(t), t)
        cam = self.camera(t); s, ox, oy = cam
        if abs(s - 1) > 1e-3 or ox or oy:
            img = img.resize((W, H), Image.BICUBIC, box=(ox, oy, ox + W / s, oy + H / s))
        else:
            img = img.copy()
        d = ImageDraw.Draw(img, "RGBA")
        # khoanh vùng
        for hl in self.hl:
            a = fade(t, hl["t0"], hl["t1"])
            if a <= 0: continue
            x, y, w, h = hl["box"]; pad = hl.get("pad", 8)
            # Khung "bật" vào: thu từ rộng về đúng vùng trong 0,35 giây
            grow = 22 * (1 - ease((t - hl["t0"]) / 0.35))
            x0, y0 = self.to_screen(cam, x - pad, y - pad); x1, y1 = self.to_screen(cam, x + w + pad, y + h + pad)
            x0 -= grow; y0 -= grow; x1 += grow; y1 += grow
            if hl.get("dim", True):
                mask = Image.new("L", (W, H), int(hl.get("dim_alpha", 95) * a)); md = ImageDraw.Draw(mask)
                md.rounded_rectangle([x0, y0, x1, y1], radius=12, fill=0)
                img.paste((15, 23, 42), (0, 0), mask); d = ImageDraw.Draw(img, "RGBA")
            col = hl.get("color", ACCENT)
            # Vầng sáng nhịp nhàng quanh khung để mắt người xem bắt ngay vào vùng cần chú ý
            age = t - hl["t0"]
            if age > 0.3:
                pulse = 0.5 + 0.5 * math.sin((age - 0.3) * 2 * math.pi / 1.1)
                for k, alpha in ((6, 110), (12, 55), (18, 25)):
                    g = k + 4 * pulse
                    rrect(d, (x0 - g, y0 - g, x1 + g, y1 + g), 14 + k, outline=col + (int(alpha * a * (0.45 + 0.55 * pulse)),), width=3)
            rrect(d, (x0, y0, x1, y1), 12, outline=col + (int(255 * a),), width=5)
        # chú thích
        for c in self.callouts:
            a = fade(t, c["t0"], c["t1"])
            if a <= 0: continue
            self.draw_callout(d, cam, c, a)
        for n in self.notices:
            a = fade(t, n["t0"], n["t1"], 0.35)
            if a > 0: img = self.draw_notice(img, n, a); d = ImageDraw.Draw(img, "RGBA")
        if self.deflist: self.draw_deflist(d, t)
        # nháy chuột
        for (tc, x, y) in self.clicks:
            k = (t - tc) / 0.5
            if 0 <= k <= 1:
                sx, sy = self.to_screen(cam, x, y); r = 14 + 34 * k
                d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=BLUE + (int(220 * (1 - k)),), width=5)
                d.ellipse([sx - r * 0.45, sy - r * 0.45, sx + r * 0.45, sy + r * 0.45], fill=BLUE + (int(60 * (1 - k)),))
        # con trỏ
        if self.cursor and t >= self.cursor[0][0] - 0.3:
            x, y = interp_keys(self.cursor, t)
            sx, sy = self.to_screen(cam, x, y)
            pressed = any(0 <= t - tc <= 0.15 for tc, _, _ in self.clicks)
            self.draw_cursor(d, sx, sy, 0.92 if pressed else 1.0)
        self.draw_chrome(d, t)
        return img

    def draw_cursor(self, d, x, y, k=1.0):
        pts = [(0, 0), (0, 30), (8, 23), (13, 35), (18, 33), (13, 21), (23, 21)]
        sc = 1.25 * k
        poly = [(x + px * sc, y + py * sc) for px, py in pts]
        sh = [(px + 2, py + 3) for px, py in poly]
        d.polygon(sh, fill=(15, 23, 42, 60))
        d.polygon(poly, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=2)

    def draw_callout(self, d, cam, c, a):
        x, y, w, h = c["box"]
        f = font("s", 24); lines = wrap(c["text"], f, c.get("maxw", 560))
        tw = max(f.getlength(l) for l in lines); th = 34 * len(lines)
        side = c.get("side", "below")
        if side == "below": ax, ay = self.to_screen(cam, x, y + h); bx, by = ax, ay + 18
        elif side == "above": ax, ay = self.to_screen(cam, x, y); bx, by = ax, ay - 18 - th - 28
        elif side == "right": ax, ay = self.to_screen(cam, x + w, y); bx, by = ax + 20, ay
        else: ax, ay = self.to_screen(cam, x, y); bx, by = ax - tw - 56, ay
        bx = min(max(bx, 40), W - tw - 80); by = min(max(by, 30), H - th - 130)
        by += 14 * (1 - a)
        rrect(d, (bx + 3, by + 5, bx + tw + 46, by + th + 31), 12, fill=(15, 23, 42, int(40 * a)))
        rrect(d, (bx, by, bx + tw + 44, by + th + 26), 12, fill=NAVY + (int(245 * a),))
        d.rectangle([bx, by + 12, bx + 5, by + th + 14], fill=ACCENT + (int(255 * a),))
        for i, l in enumerate(lines):
            d.text((bx + 24, by + 13 + i * 34), l, font=f, fill=(255, 255, 255, int(255 * a)))

    def draw_notice(self, img, n, a):
        ov = Image.new("RGBA", (W, H), (15, 23, 42, int(110 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), ov)
        d = ImageDraw.Draw(img, "RGBA")
        cw = 1080; f1 = font("b", 34); f2 = font("r", 28)
        lines = []
        for p in n["lines"]: lines += wrap(p, f2, cw - 120)
        ch = 110 + 44 * len(lines) + 30
        x0 = (W - cw) / 2; y0 = (H - ch) / 2 - 20 + 14 * (1 - a)
        rrect(d, (x0, y0, x0 + cw, y0 + ch), 18, fill=(255, 255, 255, int(255 * a)))
        rrect(d, (x0, y0, x0 + 10, y0 + ch), 4, fill=(217, 119, 6, int(255 * a)))
        d.text((x0 + 60, y0 + 46), n["title"], font=f1, fill=NAVY + (int(255 * a),))
        for i, l in enumerate(lines):
            d.text((x0 + 60, y0 + 110 + i * 44), l, font=f2, fill=INK + (int(255 * a),))
        return img.convert("RGB")

    def draw_deflist(self, d, t):
        dl = self.deflist; a = fade(t, dl["t0"], dl["t1"], 0.3)
        if a <= 0: return
        x0, y0 = dl["x"], dl["y"]; wbox = 760; rowh = 92
        rrect(d, (x0 + 4, y0 + 6, x0 + wbox + 4, y0 + 30 + rowh * len(dl["items"]) + 6), 16, fill=(15, 23, 42, int(40 * a)))
        rrect(d, (x0, y0, x0 + wbox, y0 + 30 + rowh * len(dl["items"])), 16, fill=(255, 255, 255, int(250 * a)), outline=BORDER + (int(255 * a),), width=2)
        cur = None
        for tt, i in dl["hi"]:
            if t >= tt: cur = i
        for i, (name, desc, col) in enumerate(dl["items"]):
            ry = y0 + 15 + i * rowh
            on = i == cur
            if on: rrect(d, (x0 + 12, ry, x0 + wbox - 12, ry + rowh - 8), 12, fill=(232, 239, 251, int(255 * a)))
            rrect(d, (x0 + 28, ry + 18, x0 + 28 + font("s", 22).getlength(name) + 28, ry + 52), 8, fill=col[0] + (int(255 * a),))
            d.text((x0 + 42, ry + 35), name, font=font("s", 22), fill=col[1] + (int(255 * a),), anchor="lm")
            d.text((x0 + 28, ry + 58), desc, font=font("r", 21), fill=(INK if on else MUTED) + (int(255 * a),))

    def draw_chrome(self, d, t):
        a = min(1.0, t / 0.4)
        f = font("s", 24); f2 = font("m", 17); tag = "Dữ liệu minh họa"
        sw = (f.getlength(self.step) + 74) if self.step else 0; tw = f2.getlength(tag) + 32
        total = sw + (14 if sw else 0) + tw
        x0 = (W - total) / 2; y0 = 20
        if self.step:
            rrect(d, (x0, y0, x0 + sw, y0 + 54), 27, fill=(255, 255, 255, int(248 * a)), outline=(203, 213, 225, int(255 * a)), width=2)
            d.ellipse([x0 + 24, y0 + 21, x0 + 36, y0 + 33], fill=BLUE + (int(255 * a),))
            d.text((x0 + 50, y0 + 27), self.step, font=f, fill=NAVY + (int(255 * a),), anchor="lm")
            x0 += sw + 14
        rrect(d, (x0, y0 + 11, x0 + tw, y0 + 43), 16, fill=(241, 245, 249, int(240 * a)), outline=(203, 213, 225, int(255 * a)), width=1)
        d.text((x0 + 16, y0 + 27), tag, font=f2, fill=MUTED + (int(255 * a),), anchor="lm")

    # ---------- màn tiêu đề ----------
    def render_title(self, t):
        tt = self.title
        img = Image.new("RGB", (W, H), WHITE); d = ImageDraw.Draw(img, "RGBA")
        # nền: dải xanh mảnh bên trái + lưới chấm nhạt
        for gx in range(980, W, 48):
            for gy in range(60, H, 48):
                d.ellipse([gx - 1.5, gy - 1.5, gx + 1.5, gy + 1.5], fill=(203, 213, 225, 255))
        bar = ease(t / 0.6)
        d.rectangle([0, 0, int(16 * bar), H], fill=BLUE)
        def item(delay, fn):
            k = ease((t - delay) / 0.55)
            if k > 0: fn(k)
        logo = Image.open(LOGO).convert("RGBA").resize((132, 132), Image.LANCZOS)
        def p_logo(k):
            lg = logo.copy(); lg.putalpha(lg.getchannel("A").point(lambda v: int(v * k)))
            img.paste(lg, (160, int(220 + 20 * (1 - k))), lg)
            d.text((320, 262 + 20 * (1 - k)), "ỦY BAN KIỂM TRA", font=font("b", 30), fill=INK + (int(255 * k),))
            d.text((320, 304 + 20 * (1 - k)), "ĐẢNG ỦY PHƯỜNG TÂN MỸ", font=font("b", 24), fill=(220, 38, 38, int(255 * k)))
        item(0.1, p_logo)
        item(0.45, lambda k: d.text((160, 440 + 24 * (1 - k)), tt["kicker"], font=font("s", 30), fill=BLUE + (int(255 * k),)))
        def p_title(k):
            for i, l in enumerate(tt["title"]):
                d.text((156, 500 + i * 92 + 28 * (1 - k)), l, font=font("b", 78), fill=NAVY + (int(255 * k),))
        item(0.7, p_title)
        y_sub = 500 + 92 * len(tt["title"]) + 40
        item(1.0, lambda k: d.rectangle([160, y_sub, 160 + int(120 * k), y_sub + 6], fill=BLUE))
        item(1.15, lambda k: d.text((160, y_sub + 34 + 16 * (1 - k)), tt["sub"], font=font("m", 34), fill=MUTED + (int(255 * k),)))
        if tt.get("foot"):
            item(1.4, lambda k: d.text((160, H - 110), tt["foot"], font=font("m", 24), fill=MUTED + (int(255 * k),)))
        return img

def render_scene(sc, out, prev_last=None):
    tmp = out[:-4] + ".tmp.mp4"
    n = int(round(sc.dur * FPS))
    p = subprocess.Popen([ffmpeg_exe(), "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    last = None
    for i in range(n):
        t = i / FPS
        fr = sc.render(t)
        if prev_last is not None and t < XFADE:
            fr = Image.blend(prev_last, fr, ease(t / XFADE))
        p.stdin.write(fr.tobytes()); last = fr
    p.stdin.close(); p.wait()
    assert p.returncode == 0
    os.replace(tmp, out)
    return last
