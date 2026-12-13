#!/usr/bin/env python3
"""
Shrink the images inside a museum .glb (the meshes, Draco-compressed, are left untouched) and repair missing textures.

    python3 scripts/optimize-glb.py IN.glb OUT.glb [--bark design/museum/assets/textures] [--max 512]

- roughness / displacement maps: at most 512 px
- normal maps of outdoor surfaces (grass, leaves, bark, concrete): 512 px; other normal maps at most 1024 px
- 2K colour maps: 1024 px; other images keep their size
- every image is re-encoded as WebP and kept only if smaller than before
- --bark DIR: textures that have no image (the optimized entrance.glb has two, the bark of the realistic trees) get the
  willow bark from DIR (bark_willow_02_diff_1k.jpg / bark_willow_02_nor_gl_1k.jpg), by material slot
- --max N: every image at most N px (a lighter copy, e.g. for phones)
The source files in Documents/CSP Museum are never changed: run it on the project's copies.
"""
import io, json, re, struct, sys
from PIL import Image

def read_glb(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF', 'not a GLB'
    off, js, bin_ = 12, None, b''
    while off < len(b):
        ln, kind = struct.unpack('<II', b[off:off + 8])
        chunk = b[off + 8:off + 8 + ln]
        if kind == 0x4E4F534A: js = json.loads(chunk)
        elif kind == 0x004E4942: bin_ = chunk
        off += 8 + ln
    return js, bin_

def write_glb(path, js, views):
    # rebuild the binary chunk: every bufferView in order, 4-byte aligned
    out = bytearray()
    for v, data in zip(js['bufferViews'], views):
        while len(out) % 4: out.append(0)
        v['byteOffset'] = len(out); v['byteLength'] = len(data); v['buffer'] = 0
        out += data
    while len(out) % 4: out.append(0)
    js['buffers'] = [{'byteLength': len(out)}]
    j = json.dumps(js, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    total = 12 + 8 + len(j) + 8 + len(out)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(j), 0x4E4F534A)); f.write(j)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)

def webp(img, q, lossless=False):
    buf = io.BytesIO()
    img.save(buf, 'WEBP', quality=q, method=6, lossless=lossless)
    return buf.getvalue()

MAX = None   # --max N: cap every image at N px (e.g. a lighter copy for phones)

def plan(name):
    n = name.lower()
    if MAX: return MAX, 80
    if re.search(r'rough|disp', n): return 512, 85
    if re.search(r'nor(_gl)?|normal', n): return (512 if re.search(r'grass|leaf|bark|concrete', n) else 1024), 88
    if '2k' in n: return 1024, 85
    return None, 85

def main():
    a = sys.argv[1:]
    src, dst = a[0], a[1]
    bark = a[a.index('--bark') + 1] if '--bark' in a else None
    global MAX
    MAX = int(a[a.index('--max') + 1]) if '--max' in a else None
    js, bin_ = read_glb(src)
    views = [bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in js['bufferViews']]
    before = sum(len(x) for x in views)
    for im in js.get('images', []):
        if 'bufferView' not in im: continue
        data = views[im['bufferView']]
        img = Image.open(io.BytesIO(data)); img.load()
        mx, q = plan(im.get('name', ''))
        if mx and max(img.size) > mx:
            img = img.resize((max(1, img.width * mx // max(img.size)), max(1, img.height * mx // max(img.size))), Image.LANCZOS)
        mode = 'RGBA' if 'A' in img.getbands() else 'RGB'
        new = webp(img.convert(mode), q)
        if len(new) < len(data):
            views[im['bufferView']] = new; im['mimeType'] = 'image/webp'
    if bark:
        # textures with no image: find the slot that uses them and give them the willow bark
        files = {'baseColorTexture': 'bark_willow_02_diff_1k.jpg', 'normalTexture': 'bark_willow_02_nor_gl_1k.jpg'}
        broken = {i for i, t in enumerate(js.get('textures', [])) if 'source' not in t and not any('source' in e for e in t.get('extensions', {}).values())}
        def slots(m):
            pbr = m.get('pbrMetallicRoughness', {})
            yield 'baseColorTexture', pbr.get('baseColorTexture')
            yield 'normalTexture', m.get('normalTexture')
        for m in js.get('materials', []):
            for slot, ref in slots(m):
                if not ref or ref['index'] not in broken or slot not in files: continue
                img = Image.open(f'{bark}/{files[slot]}').convert('RGB')
                if slot == 'normalTexture': img = img.resize((512, 512), Image.LANCZOS)
                views.append(webp(img, 85)); js['bufferViews'].append({'buffer': 0, 'byteLength': 0})
                js['images'].append({'bufferView': len(views) - 1, 'mimeType': 'image/webp', 'name': files[slot].rsplit('.', 1)[0]})
                js['textures'][ref['index']]['extensions'] = {'EXT_texture_webp': {'source': len(js['images']) - 1}}
                broken.discard(ref['index'])
                print(f'  repaired: {m["name"]} {slot} -> {files[slot]}')
        if 'EXT_texture_webp' not in js.get('extensionsUsed', []): js.setdefault('extensionsUsed', []).append('EXT_texture_webp')
    write_glb(dst, js, views)
    after = sum(len(x) for x in views)
    print(f'{src}: {before / 1e6:.2f} MB -> {after / 1e6:.2f} MB of data')

if __name__ == '__main__':
    main()
