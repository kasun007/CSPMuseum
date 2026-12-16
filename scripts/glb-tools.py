#!/usr/bin/env python3
"""
Two edits on the museum's .glb files (the project's copies; the sources in Documents/CSP Museum are never changed).

    python3 scripts/glb-tools.py strip IN.glb OUT.glb REGEX
        Remove every node whose name matches REGEX (with its children), the animation channels that move them, and
        everything only they used (meshes, materials, textures, images, accessors, buffer data).

    python3 scripts/glb-tools.py share DIR SHARED_DIR FILE.glb [FILE.glb ...]
        Images that are byte-for-byte the same in two or more of the files are written once to SHARED_DIR
        (<name>-<hash>.<ext>) and the files point to them (a relative uri) instead of carrying their own copy. The
        browser then downloads each shared texture once for the whole visit, not once per room. Run it on the rooms,
        not on the entrance (the first view should stay one download). DIR/textures.json lists each file's shared
        images, so the page can fetch them alongside the .glb instead of after it.
"""
import hashlib, json, os, re, struct, sys


def read_glb(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF', 'not a GLB: ' + path
    off, js, bin_ = 12, None, b''
    while off < len(b):
        ln, kind = struct.unpack('<II', b[off:off + 8])
        chunk = b[off + 8:off + 8 + ln]
        if kind == 0x4E4F534A: js = json.loads(chunk)
        elif kind == 0x004E4942: bin_ = chunk
        off += 8 + ln
    return js, bin_


def view_bytes(js, bin_, i):
    v = js['bufferViews'][i]
    o = v.get('byteOffset', 0)
    return bin_[o:o + v['byteLength']]


def write_glb(path, js, bin_):
    """write, keeping only the bufferViews something still points to (renumbered), the data 4-byte aligned"""
    used = sorted(set(refs(js, 'bufferView')))
    remap = {old: new for new, old in enumerate(used)}
    datas = [view_bytes(js, bin_, i) for i in used]
    views = [js['bufferViews'][i] for i in used]
    renumber(js, 'bufferView', remap)
    out = bytearray()
    for v, d in zip(views, datas):
        while len(out) % 4: out.append(0)
        v['byteOffset'] = len(out); v['byteLength'] = len(d); v['buffer'] = 0
        out += d
    while len(out) % 4: out.append(0)
    js['bufferViews'] = views
    if not views: js.pop('bufferViews', None)
    js['buffers'] = [{'byteLength': len(out)}] if out else []
    if not out: js.pop('buffers', None)
    j = json.dumps(js, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    total = 12 + 8 + len(j) + (8 + len(out) if out else 0)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(j), 0x4E4F534A)); f.write(j)
        if out: f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)


def walk(x, fn):
    if isinstance(x, dict):
        fn(x)
        for v in x.values(): walk(v, fn)
    elif isinstance(x, list):
        for v in x: walk(v, fn)


def refs(js, key):
    """every integer stored under `key` anywhere in the document (except the arrays themselves)"""
    out = []
    for top, arr in js.items():
        if top == 'bufferViews' and key == 'bufferView': continue
        walk(arr, lambda d: out.append(d[key]) if isinstance(d.get(key), int) else None)
    return out


def renumber(js, key, remap, skip=()):
    def fn(d):
        if isinstance(d.get(key), int) and d[key] in remap: d[key] = remap[d[key]]
    for top, arr in js.items():
        if top in skip: continue
        walk(arr, fn)


def compact(js, arr, used, fix):
    """keep only the `used` entries of js[arr]; `fix(remap)` renumbers the references to them"""
    items = js.get(arr, [])
    keep = [i for i in range(len(items)) if i in used]
    remap = {old: new for new, old in enumerate(keep)}
    js[arr] = [items[i] for i in keep]
    if not js[arr]: js.pop(arr)
    fix(remap)


def strip(src, dst, pattern):
    js, bin_ = read_glb(src)
    rx = re.compile(pattern)
    nodes = js.get('nodes', [])
    gone = set()
    def drop(i):
        gone.add(i)
        for c in nodes[i].get('children', []): drop(c)
    for i, n in enumerate(nodes):
        if rx.search(n.get('name', '')): drop(i)
    if not gone: sys.exit('no node matches ' + pattern)
    keep = [i for i in range(len(nodes)) if i not in gone]
    nmap = {old: new for new, old in enumerate(keep)}
    js['nodes'] = [nodes[i] for i in keep]
    for n in js['nodes']:
        if 'children' in n:
            n['children'] = [nmap[c] for c in n['children'] if c in nmap]
            if not n['children']: n.pop('children')
    for s in js.get('scenes', []): s['nodes'] = [nmap[c] for c in s.get('nodes', []) if c in nmap]
    for sk in js.get('skins', []):
        sk['joints'] = [nmap[j] for j in sk['joints'] if j in nmap]
        if 'skeleton' in sk: sk['skeleton'] = nmap.get(sk['skeleton'], sk['skeleton'])
    anims = []
    for a in js.get('animations', []):
        ch = [c for c in a['channels'] if c['target'].get('node') not in gone]
        for c in ch:
            if 'node' in c['target']: c['target']['node'] = nmap[c['target']['node']]
        if not ch: continue
        used = sorted({c['sampler'] for c in ch})
        smap = {old: new for new, old in enumerate(used)}
        a['samplers'] = [a['samplers'][i] for i in used]
        for c in ch: c['sampler'] = smap[c['sampler']]
        a['channels'] = ch
        anims.append(a)
    js['animations'] = anims
    if not anims: js.pop('animations')
    gc(js)
    write_glb(dst, js, bin_)
    print(f'{src}: removed {len(gone)} nodes → {dst} ({os.path.getsize(src) // 1024} KB → {os.path.getsize(dst) // 1024} KB)')


def gc(js):
    """drop the meshes, skins, materials, textures, images, samplers and accessors nothing uses any more"""
    nodes = js.get('nodes', [])
    meshes = {n['mesh'] for n in nodes if 'mesh' in n}
    compact(js, 'meshes', meshes, lambda m: [n.__setitem__('mesh', m[n['mesh']]) for n in nodes if 'mesh' in n])
    skins = {n['skin'] for n in nodes if 'skin' in n}
    compact(js, 'skins', skins, lambda m: [n.__setitem__('skin', m[n['skin']]) for n in nodes if 'skin' in n])
    prims = [p for m in js.get('meshes', []) for p in m['primitives']]
    mats = {p['material'] for p in prims if 'material' in p}
    compact(js, 'materials', mats, lambda m: [p.__setitem__('material', m[p['material']]) for p in prims if 'material' in p])
    # textures: every {"index": n, ...} texture-info object inside the materials
    tex = set()
    def tinfo(d):
        if isinstance(d.get('index'), int): tex.add(d['index'])
    walk(js.get('materials', []), tinfo)
    def fix_tex(m):
        def fn(d):
            if isinstance(d.get('index'), int): d['index'] = m[d['index']]
        walk(js.get('materials', []), fn)
    compact(js, 'textures', tex, fix_tex)
    texs = js.get('textures', [])
    def tex_sources(t):
        out = [t['source']] if 'source' in t else []
        for e in t.get('extensions', {}).values():
            if isinstance(e, dict) and 'source' in e: out.append(e['source'])
        return out
    imgs = {s for t in texs for s in tex_sources(t)}
    def fix_img(m):
        for t in texs:
            if 'source' in t: t['source'] = m[t['source']]
            for e in t.get('extensions', {}).values():
                if isinstance(e, dict) and 'source' in e: e['source'] = m[e['source']]
    compact(js, 'images', imgs, fix_img)
    samp = {t['sampler'] for t in texs if 'sampler' in t}
    compact(js, 'samplers', samp, lambda m: [t.__setitem__('sampler', m[t['sampler']]) for t in texs if 'sampler' in t])
    # accessors: primitive attributes / indices / morph targets (not the Draco extension's own ids), skins, animations
    acc = set()
    for p in prims:
        acc.update(p.get('attributes', {}).values())
        if 'indices' in p: acc.add(p['indices'])
        for t in p.get('targets', []): acc.update(t.values())
    for s in js.get('skins', []):
        if 'inverseBindMatrices' in s: acc.add(s['inverseBindMatrices'])
    for a in js.get('animations', []):
        for s in a['samplers']: acc.update((s['input'], s['output']))
    def fix_acc(m):
        for p in prims:
            p['attributes'] = {k: m[v] for k, v in p.get('attributes', {}).items()}
            if 'indices' in p: p['indices'] = m[p['indices']]
            if 'targets' in p: p['targets'] = [{k: m[v] for k, v in t.items()} for t in p['targets']]
        for s in js.get('skins', []):
            if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = m[s['inverseBindMatrices']]
        for a in js.get('animations', []):
            for s in a['samplers']: s['input'], s['output'] = m[s['input']], m[s['output']]
    compact(js, 'accessors', acc, fix_acc)


def share(base, shared, files):
    os.makedirs(shared, exist_ok=True)
    docs = {f: read_glb(os.path.join(base, f)) for f in files}
    count = {}
    for f, (js, bin_) in docs.items():
        for h in {hashlib.sha1(view_bytes(js, bin_, im['bufferView'])).hexdigest() for im in js.get('images', []) if 'bufferView' in im}:
            count[h] = count.get(h, 0) + 1
    ext = {'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/ktx2': 'ktx2'}
    rel = os.path.relpath(shared, base).replace(os.sep, '/')
    saved = 0
    manifest_path = os.path.join(base, 'textures.json')
    manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
    for f, (js, bin_) in docs.items():
        before = os.path.getsize(os.path.join(base, f))
        n = 0
        for i, im in enumerate(js.get('images', [])):
            if 'bufferView' not in im: continue
            data = view_bytes(js, bin_, im['bufferView'])
            h = hashlib.sha1(data).hexdigest()
            if count[h] < 2: continue
            name = re.sub(r'[^A-Za-z0-9_-]+', '_', im.get('name') or f'image{i}')[:60]
            fn = f'{name}-{h[:10]}.{ext.get(im.get("mimeType"), "bin")}'
            out = os.path.join(shared, fn)
            if not os.path.exists(out): open(out, 'wb').write(data)
            im.pop('bufferView'); im['uri'] = f'{rel}/{fn}'
            n += 1
        uris = [im['uri'] for im in js.get('images', []) if im.get('uri', '').startswith(rel + '/')]
        if uris: manifest[f] = uris
        if n:
            write_glb(os.path.join(base, f), js, bin_)
            after = os.path.getsize(os.path.join(base, f)); saved += before - after
            print(f'{f}: {n} shared images, {before // 1024} KB → {after // 1024} KB')
    json.dump(manifest, open(manifest_path, 'w'), indent=1, sort_keys=True)
    print(f'{base}: {saved / 1e6:.2f} MB moved to {shared}')


if __name__ == '__main__':
    cmd, *args = sys.argv[1:]
    if cmd == 'strip': strip(*args)
    elif cmd == 'share': share(args[0], args[1], args[2:])
    else: sys.exit(__doc__)
