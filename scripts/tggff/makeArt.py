#!/usr/bin/env python3
"""Génère les visuels originaux (logo, fond, icônes). Usage : python3 scripts/tggff/makeArt.py"""
import os
import random
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'tggff')
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')

FONT = {
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    'I': ['111', '010', '010', '010', '010', '010', '111'],
    'N': ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
    ' ': ['000'] * 7,
}
ACCENT = {'É': 'E'}


def cells(text):
    x = 0
    for char in text:
        glyph = FONT[ACCENT.get(char, char)]
        for row, line in enumerate(glyph):
            for col, bit in enumerate(line):
                if bit == '1':
                    yield x + col, row
        if char == 'É':
            yield x + 3, -3
            yield x + 2, -2
        x += len(glyph[0]) + 1


def width_of(text):
    return sum(len(FONT[ACCENT.get(c, c)][0]) + 1 for c in text) - 1


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def word(img, text, x0, y0, size, depth, top, bottom):
    """Lettres en blocs extrudés avec contour sombre."""
    d = ImageDraw.Draw(img)
    pts = sorted(cells(text), key=lambda p: (p[1], p[0]))
    edge = max(3, size // 6)
    for cx, cy in pts:
        x, y = x0 + cx * size, y0 + cy * size
        d.rectangle([x - edge, y - edge, x + size + edge, y + size + depth + edge], fill=(14, 9, 30, 255))
    for cx, cy in pts:
        x, y = x0 + cx * size, y0 + cy * size
        d.rectangle([x, y + depth, x + size - 1, y + size + depth - 1], fill=mix(bottom, (10, 6, 25), .55) + (255,))
    rng = random.Random(text)
    for cx, cy in pts:
        x, y = x0 + cx * size, y0 + cy * size
        base = mix(top, bottom, max(0, min(1, cy / 6)))
        base = mix(base, (255, 255, 255), rng.random() * .1)
        d.rectangle([x, y, x + size - 1, y + size - 1], fill=base + (255,))
        d.rectangle([x, y, x + size - 1, y + size // 8], fill=mix(base, (255, 255, 255), .35) + (255,))
        d.rectangle([x, y + size - size // 8, x + size - 1, y + size - 1], fill=mix(base, (0, 0, 0), .25) + (255,))


def logo():
    big, small = 34, 11
    w = width_of('CRAFT') * big + 80
    img = Image.new('RGBA', (w, 7 * big + 7 * small + 110), (0, 0, 0, 0))
    word(img, 'CRAFT', 40, 24, big, 14, (232, 214, 255), (132, 76, 238))
    sub = 'TGGFF_OFF ÉDITION'
    sx = (w - width_of(sub) * small) // 2
    word(img, sub, sx, 24 + 7 * big + 62, small, 5, (190, 255, 250), (20, 196, 214))
    img.crop(img.getbbox()).save(os.path.join(OUT, 'logo.png'), optimize=True)


def cube(d, x, y, s, colors):
    top, left, right = colors
    h = s // 2
    d.polygon([(x, y), (x + s, y + h), (x, y + s), (x - s, y + h)], fill=top)
    d.polygon([(x - s, y + h), (x, y + s), (x, y + 2 * s), (x - s, y + h + s)], fill=left)
    d.polygon([(x + s, y + h), (x, y + s), (x, y + 2 * s), (x + s, y + h + s)], fill=right)


GRASS = ((64, 190, 160), (58, 40, 84), (44, 30, 68))
STONE = ((104, 92, 150), (66, 56, 104), (50, 42, 82))
CRYSTAL = ((214, 150, 255), (150, 80, 230), (110, 56, 190))
WOOD = ((150, 104, 120), (104, 68, 90), (80, 52, 72))
LEAF = ((126, 96, 230), (90, 64, 180), (68, 48, 144))


def shade(colors, f):
    return tuple(mix((24, 16, 52), c, f) for c in colors)


def background():
    w, h = 1600, 900
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=mix((12, 8, 34), (86, 40, 128), (y / h) ** 1.6))
    rng = random.Random(7)
    for _ in range(260):
        x, y = rng.randrange(w), rng.randrange(int(h * .62))
        s = rng.choice([2, 2, 3, 4])
        d.rectangle([x, y, x + s, y + s], fill=mix((120, 110, 190), (240, 240, 255), rng.random()))
    d.rectangle([1240, 210, 1340, 310], fill=(238, 230, 255))
    d.rectangle([1262, 232, 1290, 260], fill=(206, 196, 236))
    d.rectangle([1300, 272, 1318, 290], fill=(206, 196, 236))
    s = 40
    for layer, (base, amp, light) in enumerate([(560, 3, .35), (660, 3, .6), (780, 2, 1.0)]):
        heights, cur = [], 0
        for _ in range(w // (2 * s) + 4):
            cur = max(-amp, min(amp, cur + rng.choice([-1, 0, 0, 1])))
            heights.append(cur)
        for row in range(0, 9):
            for i, hh in enumerate(heights):
                x = i * 2 * s + (row % 2) * s - s
                # les bords sont plus hauts que le centre, pour laisser la place aux boutons
                side = int(abs(x - w / 2) / (w / 2) * 3)
                y = base - (hh + side) * s + row * s
                if y > h:
                    continue
                kind = GRASS if row == 0 else STONE
                if row > 1 and rng.random() < .035:
                    kind = CRYSTAL
                cube(d, x, y, s, shade(kind, light))
            if row == 0 and layer:
                for i, hh in enumerate(heights):
                    x = i * 2 * s - s
                    if abs(x - w / 2) > 470 and rng.random() < .3:
                        side = int(abs(x - w / 2) / (w / 2) * 3)
                        y = base - (hh + side) * s
                        for k in range(1, 4):
                            cube(d, x, y - k * s, s, shade(WOOD, light))
                        for dx, dy in [(-s, 3.5), (s, 3.5), (0, 4), (0, 5)]:
                            cube(d, x + dx, int(y - dy * s), s, shade(LEAF, light))
    img.save(os.path.join(OUT, 'background.jpg'), quality=82, optimize=True)


def icon_layer(size):
    """Cube à gazon avec un T, sur fond transparent (zone sûre des icônes adaptatives)."""
    big = 1024
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s, x, y = 250, 512, 262
    d.polygon([(x, y - 14), (x + s + 14, y + s // 2 - 6), (x + s + 14, y + s + s // 2 + 8),
               (x, y + 2 * s + 16), (x - s - 14, y + s + s // 2 + 8), (x - s - 14, y + s // 2 - 6)], fill=(14, 9, 30))
    cube(d, x, y, s, ((72, 226, 196), (132, 76, 238), (96, 50, 190)))
    # T blanc en perspective sur la face gauche
    def left_face(u, v):
        return (x - s + u * s, y + s // 2 + u * s / 2 + v * s)
    for u0, v0, u1, v1 in [(.18, .18, .82, .38), (.40, .38, .60, .84)]:
        d.polygon([left_face(u0, v0), left_face(u1, v0), left_face(u1, v1), left_face(u0, v1)], fill=(255, 255, 255))

    def right_face(u, v):
        return (x + u * s, y + s - u * s / 2 + v * s)
    for u0, v0, u1, v1 in [(.18, .18, .82, .38), (.40, .38, .60, .84)]:
        d.polygon([right_face(u0, v0), right_face(u1, v0), right_face(u1, v1), right_face(u0, v1)], fill=(214, 200, 255))
    return img.resize((size, size), Image.LANCZOS)


def icons():
    for name, k in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
        folder = os.path.join(RES, f'mipmap-{name}')
        os.makedirs(folder, exist_ok=True)
        icon_layer(int(108 * k)).save(os.path.join(folder, 'ic_foreground.png'))
        legacy = int(48 * k)
        base = Image.new('RGBA', (legacy, legacy), (28, 16, 60, 255))
        fg = icon_layer(int(legacy * 1.3))
        off = (legacy - fg.width) // 2
        base.paste(fg, (off, off), fg)
        base.save(os.path.join(folder, 'ic_launcher.png'))
    full = Image.new('RGBA', (512, 512), (28, 16, 60, 255))
    fg = icon_layer(660)
    full.paste(fg, (-74, -74), fg)
    full.save(os.path.join(OUT, 'icon.png'))
    full.save(os.path.join(ROOT, 'assets', 'favicon.png'))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    logo()
    background()
    icons()
    print('ok')
