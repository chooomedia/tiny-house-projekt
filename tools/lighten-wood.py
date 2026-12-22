"""Hellt eine CC0-Holztextur zu heller Lärche auf (Gradient-Map auf die Helligkeit).

Maserung, Fugen und Kanten bleiben erhalten, weil nur die Helligkeit des Originals
auf eine helle Lärchen-Palette abgebildet wird. Normal- und Roughness-Map bleiben
unverändert und passen darum weiter. Die Palette ist eine gestalterische Annahme.

Aufruf: .venv/bin/python tools/lighten-wood.py <in diffuse.jpg> <out diffuse.jpg>
"""
import sys
from PIL import Image, ImageOps

# Helligkeit 0..1 -> Farbe (sRGB). Dunkle Fugen bleiben dunkel, Brettflächen hell.
PALETTE = [(0.0, (150, 112, 74)), (0.35, (200, 160, 112)), (0.7, (226, 192, 146)), (1.0, (242, 218, 180))]


def lut(channel):
    out = []
    for i in range(256):
        t = i / 255
        for (t0, c0), (t1, c1) in zip(PALETTE, PALETTE[1:]):
            if t <= t1:
                k = (t - t0) / (t1 - t0)
                out.append(round(c0[channel] + (c1[channel] - c0[channel]) * k))
                break
    return out


def main(src, dst):
    gray = ImageOps.autocontrast(Image.open(src).convert('L'), cutoff=1)
    rgb = Image.merge('RGB', [gray.point(lut(c)) for c in range(3)])
    rgb.save(dst, quality=90)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
