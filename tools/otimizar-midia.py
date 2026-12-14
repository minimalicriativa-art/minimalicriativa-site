"""Otimiza as mídias de um produto para o site.

Uso:
    python tools/otimizar-midia.py "assets/Produtos/<Categoria>/<Coleção>/#01" <id-do-produto>

- Imagens (jpg, jpeg, png, webp): redimensiona para no
  máximo 1200 px no lado maior e salva em WebP (qualidade 78).
- Vídeos (mp4, mov, webm, m4v): gera um loop mudo e leve em dois formatos,
  WebM (VP9) e MP4 (H.264, fallback), com no máximo 1280 px de altura, até 30 fps e
  até 15 segundos, além de um pôster WebP do primeiro quadro.

Os arquivos saem em public/catalogo/<id-do-produto>/ com o mesmo número do
original: 01.webp, 02.webp... e, para vídeo, 04.mp4, 04.webm e 04-poster.webp.
A ordem dos números é a ordem do site; a 01 é a capa.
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
# Qualidade do vídeo: nítido no celular e no computador, ainda leve (ajustado em 2026-11-29).
VIDEO_MAX_HEIGHT = 1280
VIDEO_FPS = 30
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


def optimize_video(src: Path, out_dir: Path, name: str):
    scale = f"scale=-2:'min({VIDEO_MAX_HEIGHT},ih)':flags=lanczos,fps='min({VIDEO_FPS},source_fps)'"
    common = ["-i", str(src), "-t", str(VIDEO_MAX_SECONDS), "-an", "-vf", scale]
    # WebM VP9 (Chrome, Firefox, Edge, Safari recente): o mais leve.
    ffmpeg(*common, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "31",
           "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
           str(out_dir / f"{name}.webm"))
    # MP4 H.264: compatibilidade com qualquer navegador.
    ffmpeg(*common, "-c:v", "libx264", "-preset", "slow", "-crf", "22",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           str(out_dir / f"{name}.mp4"))
    # Pôster: aparece na hora enquanto o vídeo carrega.
    poster_png = out_dir / "_poster.png"
    ffmpeg("-i", str(src), "-frames:v", "1", "-vf", scale, str(poster_png))
    optimize_image(poster_png, out_dir / f"{name}-poster.webp")
    poster_png.unlink()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src_dir, product_id = Path(sys.argv[1]), sys.argv[2]
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "catalogo" / product_id
    out_dir.mkdir(parents=True, exist_ok=True)

    # A ordem do site é a ordem dos arquivos na pasta (01, 02, 03...).
    # A 01 é a capa do produto; o nome numérico de cada arquivo é mantido.
    # Só entram arquivos numerados: o resto da pasta (ex.: o gabarito vendido) nunca é publicado.
    files = sorted(p for p in src_dir.iterdir()
                   if p.is_file() and p.stem.isdigit() and p.suffix.lower() in IMAGE_EXT | VIDEO_EXT)
    media = []
    for src in files:
        name = src.stem
        if src.suffix.lower() in IMAGE_EXT:
            optimize_image(src, out_dir / f"{name}.webp")
            media.append(f"{name}.webp")
        else:
            optimize_video(src, out_dir, name)
            media.append(f"{name}.mp4")

    print(f"Saída: {out_dir.relative_to(root)}")
    for p in sorted(out_dir.iterdir()):
        print(f"  {p.name:<16} {p.stat().st_size / 1024:8.0f} KB")
    base = f"/catalogo/{product_id}"
    # Lista para a coluna "media" do produto no Supabase (ou no painel da loja).
    print(json.dumps({"media": [f"{base}/{m}" for m in media]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
