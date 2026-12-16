#!/usr/bin/env python3
"""
Halve a Radiance .hdr sky (RGBE) in each direction: a lighter copy for phones.

    python3 scripts/hdr-resize.py IN.hdr OUT.hdr [TIMES]     (TIMES halvings, default 1: 1024×512 → 512×256)

Each output pixel is the average light of the 2×2 input pixels it covers (in linear light, so the sun and the moon keep
their energy). Written with the standard run-length encoding. Pure Python (no numpy).
"""
import math, sys

def read(path):
    b = open(path, 'rb').read()
    i = 0; header = []
    while True:
        j = b.index(b'\n', i); line = b[i:j].decode('latin-1'); i = j + 1
        if line == '': break
        header.append(line)
    j = b.index(b'\n', i); size = b[i:j].decode().split(); i = j + 1
    assert size[0] == '-Y' and size[2] == '+X', 'unsupported orientation ' + ' '.join(size)
    h, w = int(size[1]), int(size[3])
    px = []
    for _ in range(h):
        if b[i] == 2 and b[i + 1] == 2 and (b[i + 2] << 8 | b[i + 3]) == w:
            i += 4; ch = [bytearray() for _ in range(4)]
            for c in range(4):
                while len(ch[c]) < w:
                    n = b[i]; i += 1
                    if n > 128: ch[c] += bytes([b[i]]) * (n - 128); i += 1
                    else: ch[c] += b[i:i + n]; i += n
            row = [(ch[0][x], ch[1][x], ch[2][x], ch[3][x]) for x in range(w)]
        else:
            row = [tuple(b[i + 4 * x:i + 4 * x + 4]) for x in range(w)]; i += 4 * w
        px.append([rgbe2f(*p) for p in row])
    return header, w, h, px

def rgbe2f(r, g, b, e):
    if e == 0: return (0.0, 0.0, 0.0)
    f = math.ldexp(1.0, e - 136)
    return (r * f, g * f, b * f)

def f2rgbe(r, g, b):
    v = max(r, g, b)
    if v < 1e-32: return (0, 0, 0, 0)
    m, e = math.frexp(v); s = m * 256.0 / v
    return (int(r * s), int(g * s), int(b * s), e + 128)

def half(w, h, px):
    out = []
    for y in range(0, h, 2):
        a, b = px[y], px[y + 1]
        out.append([tuple((a[x][c] + a[x + 1][c] + b[x][c] + b[x + 1][c]) / 4 for c in range(3)) for x in range(0, w, 2)])
    return w // 2, h // 2, out

def rle(data):
    out = bytearray(); i = 0; n = len(data)
    while i < n:
        run = 1
        while i + run < n and run < 127 and data[i + run] == data[i]: run += 1
        if run >= 3: out += bytes([128 + run, data[i]]); i += run; continue
        j = i
        while j < n and j - i < 128:
            if j + 2 < n and data[j] == data[j + 1] == data[j + 2]: break
            j += 1
        out += bytes([j - i]) + data[i:j]; i = j
    return out

def write(path, header, w, h, px):
    with open(path, 'wb') as f:
        f.write(('\n'.join(header) + '\n\n').encode('latin-1'))
        f.write(f'-Y {h} +X {w}\n'.encode())
        for row in px:
            e = [f2rgbe(*p) for p in row]
            f.write(bytes([2, 2, w >> 8, w & 255]))
            for c in range(4): f.write(rle(bytes(p[c] for p in e)))

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]; times = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    header, w, h, px = read(src)
    for _ in range(times): w, h, px = half(w, h, px)
    write(dst, header, w, h, px)
    import os; print(f'{src} → {dst}: {w}×{h}, {os.path.getsize(src) // 1024} KB → {os.path.getsize(dst) // 1024} KB')
