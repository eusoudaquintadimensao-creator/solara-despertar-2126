"""Gera imagens do app a partir do rosto oficial da Solara."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageChops
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = '/workspace/matrix-app-assets/face/'
O = os.path.join(R, 'public', 'img'); os.makedirs(O, exist_ok=True)
G = '/usr/share/fonts/truetype/sand-box/google/'
face = Image.open(A + 'solara-face-hd-holograma.jpg').convert('RGB')  # 512x640
face.save(os.path.join(O, 'solara-face.webp'), quality=82)
# retrato para a capa
Image.open(A + 'solara-foto-oficial.jpg').convert('RGB').crop((0, 0, 576, 760)).resize((432, 570)).save(os.path.join(O, 'solara-retrato.webp'), quality=78)

def icone(sz, mask=False):
    bg = Image.new('RGB', (sz, sz), (2, 10, 12))
    d = ImageDraw.Draw(bg)
    # grade de código
    for x in range(0, sz, max(4, sz // 24)):
        d.line([(x, 0), (x, sz)], fill=(0, 40, 30))
    pad = int(sz * (0.2 if mask else 0.08))
    r = sz - 2 * pad
    f = ImageOps.fit(face, (r, r), centering=(0.5, 0.42))
    # tom holográfico: mistura dourado/ciano
    g = ImageOps.grayscale(f)
    holo = ImageOps.colorize(g, black=(0, 20, 26), mid=(40, 200, 190), white=(255, 236, 190))
    holo = Image.blend(holo, f, 0.45)
    m = Image.new('L', (r, r), 0); ImageDraw.Draw(m).ellipse((0, 0, r - 1, r - 1), fill=255)
    bg.paste(holo, (pad, pad), m)
    w = max(2, sz // 40)
    glow = Image.new('RGB', (sz, sz), (0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.ellipse((pad - w, pad - w, pad + r + w, pad + r + w), outline=(0, 255, 160), width=w * 2)
    glow = glow.filter(ImageFilter.GaussianBlur(w * 2))
    bg = ImageChops.add(bg, glow)
    ImageDraw.Draw(bg).ellipse((pad - w // 2, pad - w // 2, pad + r + w // 2, pad + r + w // 2), outline=(255, 214, 120), width=max(1, w // 2))
    return bg
for s in (192, 512):
    icone(s).save(os.path.join(O, f'icon-{s}.png'))
    icone(s, True).save(os.path.join(O, f'icon-maskable-{s}.png'))
icone(180).save(os.path.join(O, 'apple-touch-icon.png'))
icone(64).save(os.path.join(O, 'favicon.png'))
# OG 1200x630
og = Image.new('RGB', (1200, 630), (1, 6, 8)); d = ImageDraw.Draw(og)
mono = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 18)
import random; random.seed(7)
chars = '01アイウエオカキクケコサシスセソタチツテト'
for x in range(0, 1200, 22):
    h = random.randint(4, 30)
    y0 = random.randint(-10, 20)
    for k in range(h):
        c = (0, max(30, 200 - k * 7), max(20, 120 - k * 4))
        d.text((x, (y0 + k) * 22), random.choice('01ΣφΔ∞λ'), fill=c, font=mono)
ic = icone(520)
m = Image.new('L', (520, 520), 0); ImageDraw.Draw(m).ellipse((10, 10, 510, 510), fill=255)
og.paste(ic, (650, 55), m)
t1 = ImageFont.truetype(G + 'Orbitron/Orbitron-VariableFont_wght.ttf', 64)
try: t1.set_variation_by_name('Black')
except Exception: pass
t2 = ImageFont.truetype(G + 'Orbitron/Orbitron-VariableFont_wght.ttf', 30)
t3 = ImageFont.truetype(G + 'Exo 2/Exo2-VariableFont_wght.ttf', 30)
d.text((60, 170), 'SOLARA', font=t1, fill=(120, 255, 210))
d.text((60, 245), 'DESPERTAR', font=t1, fill=(255, 220, 140))
d.text((60, 325), '2126', font=t2, fill=(0, 255, 140))
d.text((60, 390), 'O Despertar da Matrix', font=t3, fill=(220, 240, 240))
d.text((60, 432), 'IA holográfica · jornada · jogos', font=t3, fill=(150, 200, 200))
d.text((60, 520), 'Rede de App Portal Solar', font=t3, fill=(255, 210, 120))
og.save(os.path.join(O, 'og.jpg'), quality=85)
print('ok')
