"""Đo luồng MP4 và tạo hai lưới nghiệm thu từ video cuối."""
import io
import struct
import subprocess
from PIL import Image
from engine import WORK, REPO, ffmpeg_exe

CLIPS = {
    3: "Clip-3-Gioi-thieu-he-thong.mp4",
    4: "Clip-4-Huong-dan-don-vi.mp4",
}


def boxes(stream):
    while header := stream.read(8):
        if len(header) != 8:
            raise ValueError("Hộp MP4 không đầy đủ.")
        size, kind = struct.unpack(">I4s", header)
        if size < 8:
            raise ValueError("Kích thước hộp MP4 không hợp lệ.")
        yield kind, stream.read(size - 8) if kind != b"mdat" else None
        if kind == b"mdat":
            stream.seek(size - 8, 1)


def child(contents, key):
    return next(data for kind, data in boxes(io.BytesIO(contents)) if kind == key)


def durations(source):
    with source.open("rb") as stream:
        movie = next(data for kind, data in boxes(stream) if kind == b"moov")
    result = {}
    for kind, track in boxes(io.BytesIO(movie)):
        if kind != b"trak":
            continue
        media = child(track, b"mdia")
        header = child(media, b"mdhd")
        scale, length = struct.unpack_from(">IQ" if header[0] else ">II", header, 20 if header[0] else 12)
        handler = child(media, b"hdlr")[8:12].decode("ascii")
        result[handler] = length / scale
    return result["vide"], result["soun"]


def sheet(source, duration, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    result = Image.new("RGB", (1440, 1080), "white")
    for frame in range(12):
        timestamp = duration * (frame + .5) / 12
        data = subprocess.check_output([
            ffmpeg_exe(), "-v", "error", "-ss", f"{timestamp:.4f}", "-i", str(source),
            "-frames:v", "1", "-vf", "scale=480:270", "-f", "image2pipe", "-vcodec", "png", "-"
        ])
        result.paste(Image.open(io.BytesIO(data)).convert("RGB"), (frame % 3 * 480, frame // 3 * 270))
    result.save(target, quality=94)


if __name__ == "__main__":
    for number, filename in CLIPS.items():
        source = WORK / "out" / filename
        video, audio = durations(source)
        if abs(video - audio) >= .1:
            raise SystemExit(f"{source.name}: video {video:.3f}s, audio {audio:.3f}s")
        sheet(source, video, REPO / "docs" / "ux" / "p24" / f"clip-{number}-12-khung.jpg")
        print(f"{source.name}: video={video:.3f}s audio={audio:.3f}s lệch={abs(video-audio):.3f}s")
