"""Otimiza as mídias de um produto para o site.

Uso:
    python tools/otimizar-midia.py "assets/Produtos/<Categoria>/<Coleção>/#01" <id-do-produto>

- Imagens (jpg, jpeg, png, webp): redimensiona para no
  máximo 1200 px no lado maior e salva em WebP (qualidade 78).
- Vídeos (mp4, mov, webm, m4v): gera um loop mudo e leve em dois formatos,
  WebM (VP9) e MP4 (H.264, fallback), com no máximo 720 px de altura, 24 fps e
  até 15 segundos, além de um pôster WebP do primeiro quadro.

Os arquivos saem em assets/catalogo/<id-do-produto>/ com nomes 01.webp,
02.webp... (na ordem alfabética dos originais) e video.webm/video.mp4/video.webp.
Os originais ficam em assets/Produtos/, que não vai para o Git.

Requer: pip install pillow imageio-ffmpeg
"""

import json
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageOps

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXT = {".mp4", ".mov", ".webm", ".m4v"}
MAX_SIDE = 1200
WEBP_QUALITY = 78
VIDEO_MAX_HEIGHT = 720
VIDEO_FPS = 24
VIDEO_MAX_SECONDS = 15  # corta vídeos longos; loops curtos carregam mais rápido

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def ffmpeg(*args):
    subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def optimize_image(src: Path, dst: Path):
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        im.save(dst, "WEBP", quality=WEBP_QUALITY, method=6)


def optimize_video(src: Path, out_dir: Path):
    scale = f"scale=-2:'min({VIDEO_MAX_HEIGHT},ih)':flags=lanczos,fps={VIDEO_FPS}"
    common = ["-i", str(src), "-t", str(VIDEO_MAX_SECONDS), "-an", "-vf", scale]
    # WebM VP9 (Chrome, Firefox, Edge, Safari recente) — o mais leve.
    ffmpeg(*common, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "40",
           "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
           str(out_dir / "video.webm"))
    # MP4 H.264 — compatibilidade com qualquer navegador.
    ffmpeg(*common, "-c:v", "libx264", "-preset", "slow", "-crf", "28",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           str(out_dir / "video.mp4"))
    # Pôster: aparece instantaneamente enquanto o vídeo carrega.
    poster_png = out_dir / "_poster.png"
    ffmpeg("-i", str(src), "-frames:v", "1", "-vf", scale, str(poster_png))
    optimize_image(poster_png, out_dir / "video.webp")
    poster_png.unlink()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src_dir, product_id = Path(sys.argv[1]), sys.argv[2]
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "assets" / "catalogo" / product_id
    out_dir.mkdir(parents=True, exist_ok=True)

    files = sorted(p for p in src_dir.iterdir() if p.is_file())
    images, video = [], None
    for src in files:
        ext = src.suffix.lower()
        if ext in IMAGE_EXT:
            dst = out_dir / f"{len(images) + 1:02d}.webp"
            optimize_image(src, dst)
            images.append(dst)
        elif ext in VIDEO_EXT and video is None:
            optimize_video(src, out_dir)
            video = out_dir / "video.mp4"

    report = []
    for p in sorted(out_dir.iterdir()):
        report.append(f"  {p.name:<12} {p.stat().st_size / 1024:8.0f} KB")
    print(f"Saída: {out_dir.relative_to(root)}")
    print("\n".join(report))
    base = f"assets/catalogo/{product_id}"
    print(json.dumps({
        "images": [f"{base}/{p.name}" for p in images],
        "video": f"{base}/video" if video else None,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
