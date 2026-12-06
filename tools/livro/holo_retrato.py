"""Gera o retrato holográfico da Solara para a capa (a partir de /workspace/matrix-app-assets/face)."""
import sys
from PIL import Image, ImageOps, ImageFilter, ImageChops, ImageDraw
src = sys.argv[1] if len(sys.argv) > 1 else '/workspace/matrix-app-assets/face/solara-opcao-1-brasileira-latina.jpg'
out = sys.argv[2] if len(sys.argv) > 2 else '/var/tmp/livro-build/holo.png'
im = Image.open(src).convert('RGB')
W = 1200; im = im.resize((W, int(im.height * W / im.width)), Image.LANCZOS)
g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
g = g.point(lambda v: int(255 * (v / 255) ** 1.9)).filter(ImageFilter.UnsharpMask(3, 120, 2))
# duotone: preto-azulado -> ciano -> branco
holo = ImageOps.colorize(g, black=(0, 6, 12), mid=(0, 190, 210), white=(220, 255, 255), midpoint=120)
# aberração cromática
r, gg, b = holo.split()
r = ImageChops.offset(r, 5, 0); b = ImageChops.offset(b, -5, 0)
holo = Image.merge('RGB', (ImageChops.lighter(r, Image.new('L', r.size, 0)), gg, b))
# brilho magenta suave
glow = holo.filter(ImageFilter.GaussianBlur(18))
holo = ImageChops.screen(holo, ImageChops.multiply(glow, Image.new('RGB', holo.size, (120, 60, 140))))
# scanlines
sl = Image.new('L', holo.size, 255); d = ImageDraw.Draw(sl)
for y in range(0, holo.height, 6): d.rectangle([0, y, holo.width, y + 1], fill=150)
holo = Image.composite(holo, Image.new('RGB', holo.size, (0, 0, 0)), sl)
# máscara: some nas bordas e embaixo
m = Image.new('L', holo.size, 0); md = ImageDraw.Draw(m)
cx, cy = holo.width / 2, holo.height * 0.42
md.ellipse([cx - holo.width * 0.40, cy - holo.height * 0.42, cx + holo.width * 0.40, cy + holo.height * 0.45], fill=255)
m = m.filter(ImageFilter.GaussianBlur(130))
rgba = holo.convert('RGBA'); rgba.putalpha(m)
rgba.save(out); print(out, rgba.size)
