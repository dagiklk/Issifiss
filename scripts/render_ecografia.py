"""Genera src/assets/fx/ecografia.mp4: recreación en bucle de una ecografía.
Uso: python3 scripts/render_ecografia.py  (necesita numpy, scipy, pillow y ffmpeg)"""
import subprocess, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
W, H, FPS, T = 400, 320, 15, 6
rng = np.random.default_rng(4)
fino, grueso = gaussian_filter(rng.random((512, 512)), 0.7, mode="wrap"), gaussian_filter(rng.random((512, 512)), 1.6, mode="wrap")
fino, grueso = [(x - x.min()) / (x.max() - x.min()) for x in (fino, grueso)]
y, x = np.mgrid[0:H, 0:W].astype(float)
cx, cy, r0, r1, am = W / 2, -93, 112, 400, 0.62
r, a = np.hypot(x - cx, y - cy), np.arctan2(x - cx, y - cy)
d, an = (r - r0) / (r1 - r0), a / am
dentro = np.clip((1 - abs(an)) * 14, 0, 1) * np.clip((1 - d) * 7, 0, 1) * np.clip(d * 40, 0, 1)
p = subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 29 -preset slow -pix_fmt yuv420p -movflags +faststart -an src/assets/fx/ecografia.mp4".split(), stdin=subprocess.PIPE)
for f in range(FPS * T):
    w = 2 * np.pi * f / (FPS * T)
    mov = np.sin(w) * 0.022
    D = d + mov * (1 - d)
    onda = np.sin(an * 3.1 + np.sin(w) * 0.8) * 0.012
    v = 0.17 + 0.16 * (1 - d)
    for pos, an_, fu in ((0.05, 0.02, 0.75), (0.19, 0.012, 0.6), (0.4, 0.014, 0.7)):
        v += fu * np.exp(-(((D - pos - onda - an * an * 0.03) / an_) ** 2))
    v += np.where((D > 0.2) & (D < 0.39), 0.16 + 0.2 * np.sin((D + onda + an * 0.05) * 230 + an * 6), 0)
    hueso = 0.63 + an * an * 0.22 - 0.05 * np.cos(an * 5)
    v += 0.95 * np.exp(-(((D - hueso) / 0.022) ** 2))
    v = np.where(D > hueso + 0.03, v * 0.22, v)
    cc = [d * 300 + mov * 700 + 50, an * 170 + 256]
    g = map_coordinates(fino, cc, order=1, mode="wrap") * 0.7 + map_coordinates(grueso, cc, order=1, mode="wrap") * 0.3
    e = np.clip(v * (0.1 + g * 1.7), 0, 1) * dentro
    fondo = np.array([7, 26, 28]) / 255
    img = fondo * (1 - e[..., None]) + e[..., None] * np.array([0.88, 1.0, 0.99])
    img = (np.clip(img, 0, 1) * 255).astype("uint8")
    if f == 0:
        Image.fromarray(img).save("src/assets/fx/ecografia.webp", quality=70)
    p.stdin.write(img.tobytes())
p.stdin.close(); p.wait()
