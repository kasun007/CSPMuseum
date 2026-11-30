"""Builds the walkthrough's detailed models in Blender and exports them as glTF binaries.

Run headless from the project root:
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/walkthrough/blender/make_models.py -- design/walkthrough/assets/models

Everything is modelled in three.js coordinates (metres, y up, the front facing +z) and converted to Blender's (z up) on the
way in; the glTF exporter converts back. Each object is named after the part the walkthrough asks for (MODELS[name]); only
geometry is exported (no materials): the walkthrough applies its own materials, wear shaders and tiers.

Files:
  arch.glb       column, pilaster_rot, pilaster_hall, veranda_column, cornice, dome, roof_tile, case_pedestal, stanchion
  furniture.glb  frame_gilt, frame_heavy, bench_oak, bench_velvet_top, bench_velvet_frame, bench_stone, bust, bust_pedestal
  people.glb     m_torso, m_head, m_upper_arm, m_fore_arm, m_thigh, m_shin, c_head, c_hair
  trees.glb      palm_trunk, palm_fronds, palm_nuts, frang_wood, frang_leaves, frang_flowers
Nothing here depicts a real person: the busts and figures are generic stand-ins.
"""
import bpy, bmesh, math, sys, os, random
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'models'
os.makedirs(OUT, exist_ok=True)
TAU = math.pi * 2
random.seed(7)


def B(p):  # three (x, y up, z toward viewer) -> blender (x, y away, z up)
    return Vector((p[0], -p[2], p[1]))


def T3(v):  # blender -> three
    return (v.x, v.z, -v.y)


class MB:
    """A mesh in three.js coordinates: vertices, faces, and optional per-corner uv and colour."""

    def __init__(s):
        s.v, s.f, s.uv, s.col = [], [], [], []

    def add(s, p):
        s.v.append(tuple(p))
        return len(s.v) - 1

    def face(s, idx, uv=None, col=None):
        s.f.append(list(idx))
        s.uv.append(uv)
        s.col.append(col)

    def merge(s, o):
        off = len(s.v)
        s.v += o.v
        for f, u, c in zip(o.f, o.uv, o.col):
            s.f.append([i + off for i in f])
            s.uv.append(u)
            s.col.append(c)
        return s

    def xf(s, fn):
        s.v = [tuple(fn(p)) for p in s.v]
        return s


def move(mb, dx=0, dy=0, dz=0):
    return mb.xf(lambda p: (p[0] + dx, p[1] + dy, p[2] + dz))


def scale(mb, sx, sy=None, sz=None):
    sy = sx if sy is None else sy
    sz = sx if sz is None else sz
    return mb.xf(lambda p: (p[0] * sx, p[1] * sy, p[2] * sz))


def roty(mb, a):
    c, s = math.cos(a), math.sin(a)
    return mb.xf(lambda p: (p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c))


def to_obj(name, mb, smooth=True, sharp=None, tile=2.4, recalc=True, colors=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([B(p) for p in mb.v], [], mb.f)
    me.validate()
    bm = bmesh.new()
    bm.from_mesh(me)
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    uvl = me.uv_layers.new(name='UVMap')
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER') if colors else None
    for pi, poly in enumerate(me.polygons):
        given = mb.uv[pi] if pi < len(mb.uv) else None
        n = poly.normal
        nx, ny, nz = abs(n.x), abs(n.z), abs(n.y)
        for k, li in enumerate(poly.loop_indices):
            vi = me.loops[li].vertex_index
            P = mb.v[vi]
            if given:
                uvl.data[li].uv = given[k % len(given)]
            else:  # box projection in metres (like the walkthrough's boxUV)
                if nx >= ny and nx >= nz:
                    u, v = P[2], P[1]
                elif ny >= nz:
                    u, v = P[0], P[2]
                else:
                    u, v = P[0], P[1]
                uvl.data[li].uv = (u / tile, v / tile)
            if col is not None:
                c = mb.col[pi] or (1, 1, 1)
                col.data[li].color = (c[0], c[1], c[2], 1)
    if smooth:
        me.shade_smooth()
    if sharp:
        me.set_sharp_from_angle(angle=sharp)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


# ---------- builders ----------
def lathe(prof, n=48, phase=0.0):
    """Revolve a profile [(r, y)] round the y axis."""
    mb = MB()
    rings = []
    for r, y in prof:
        if r < 1e-6:
            rings.append([mb.add((0, y, 0))])
        else:
            rings.append([mb.add((r * math.cos(TAU * i / n + phase), y, r * math.sin(TAU * i / n + phase))) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(a) == 1:
            for i in range(n):
                mb.face([a[0], b[(i + 1) % n], b[i]])
        elif len(b) == 1:
            for i in range(n):
                mb.face([a[i], a[(i + 1) % n], b[0]])
        else:
            for i in range(n):
                mb.face([a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]])
    return mb


def bm_to_mb(bm):
    mb = MB()
    idx = {}
    for v in bm.verts:
        idx[v] = mb.add(tuple(v.co))
    for f in bm.faces:
        mb.face([idx[v] for v in f.verts])
    return mb


def bevel_box(w, h, d, cx=0, cy=0, cz=0, bev=0.02, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= h
        v.co.z *= d
    if bev > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=seg, affect='EDGES', profile=0.5)
    for v in bm.verts:
        v.co.x += cx
        v.co.y += cy
        v.co.z += cz
    mb = bm_to_mb(bm)
    bm.free()
    return mb


def sweep_rect(prof, W, H, plane='xy', tile=0.24):
    """Sweep a profile [(u outward, v along the plane normal)] round a W x H rectangle; mitred corners.
    Each side is its own strip, so uv runs along the side (u) and across the profile (v)."""
    mb = MB()
    n = len(prof)
    for side in range(4):
        rows = []
        for k, (u, v) in enumerate(prof):
            hw, hh = W / 2 + u, H / 2 + u
            corners = [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]
            a, b = corners[side], corners[(side + 1) % 4]
            pts = []
            for (x, y) in (a, b):
                pts.append((x, y, v) if plane == 'xy' else (x, v, y))
            rows.append([mb.add(p) for p in pts])
        length = W if side % 2 == 0 else H
        for k in range(n - 1):
            a0, a1 = rows[k]
            b0, b1 = rows[k + 1]
            uv = [(0, k / (n - 1)), (length / tile, k / (n - 1)), (length / tile, (k + 1) / (n - 1)), (0, (k + 1) / (n - 1))]
            mb.face([a0, a1, b1, b0], uv)
    return mb


def capsule(r0, r1, length, n=20, rings=6):
    """A tapered capsule hanging down from the origin (y from 0 to -length), rounded at both ends."""
    prof = []
    for i in range(rings + 1):  # top dome
        a = math.pi / 2 * (1 - i / rings)
        prof.append((r0 * math.cos(a), r0 * math.sin(a)))
    for i in range(1, 8):
        t = i / 8
        prof.append((r0 + (r1 - r0) * t, -length * t))
    for i in range(rings + 1):  # bottom dome
        a = math.pi / 2 * i / rings
        prof.append((r1 * math.cos(a), -length - r1 * math.sin(a)))
    prof = [(max(0, r), y) for r, y in prof]
    prof[0] = (0, prof[0][1])
    prof[-1] = (0, prof[-1][1])
    return lathe(list(reversed(prof)), n)


def ellipsoid(cx, cy, cz, rx, ry, rz, n=24, m=14):
    mb = MB()
    rows = []
    for j in range(m + 1):
        ph = math.pi * j / m
        y = math.cos(ph)
        r = math.sin(ph)
        if j in (0, m):
            rows.append([mb.add((cx, cy + ry * y, cz))])
        else:
            rows.append([mb.add((cx + rx * r * math.cos(TAU * i / n), cy + ry * y, cz + rz * r * math.sin(TAU * i / n))) for i in range(n)])
    for a, b in zip(rows, rows[1:]):
        if len(a) == 1:
            for i in range(n):
                mb.face([a[0], b[(i + 1) % n], b[i]])
        elif len(b) == 1:
            for i in range(n):
                mb.face([a[i], a[(i + 1) % n], b[0]])
        else:
            for i in range(n):
                mb.face([a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]])
    return mb


def blob(name, balls, voxel=0.01, smooth=8, ratio=0.3, extra=None):
    """An organic shape: overlapping ellipsoids [(x, y, z, r, sx, sy, sz)] fused into one surface by a voxel remesh,
    then smoothed and decimated (the modifiers are applied on export). Returns the object."""
    mb = MB()
    for x, y, z, r, sx, sy, sz in balls:
        mb.merge(ellipsoid(x, y, z, r * sx, r * sy, r * sz, 24, 14))
    if extra:
        mb.merge(extra)
    ob = to_obj(name, mb, smooth=True, recalc=False)
    rm = ob.modifiers.new('remesh', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = voxel
    sm = ob.modifiers.new('smooth', 'SMOOTH')
    sm.factor = 0.6
    sm.iterations = smooth
    dc = ob.modifiers.new('decimate', 'DECIMATE')
    dc.ratio = ratio
    return ob


# ================= ARCHITECTURE =================
def column():
    """The portico's columns: an Attic base, a fluted shaft with entasis (20 flutes), and a Doric capital. 0 to 13.57 m."""
    base = lathe([(0, 0.22), (1.02, 0.22), (1.07, 0.26), (1.08, 0.31), (1.04, 0.36), (0.95, 0.38), (0.92, 0.42), (0.95, 0.45),
                  (0.99, 0.48), (0.97, 0.52), (0.95, 0.55), (0, 0.55)], 64)
    base.merge(bevel_box(2.2, 0.22, 2.2, 0, 0.11, 0, 0.025, 2))
    shaft = MB()
    N, R = 160, 48
    y0, y1 = 0.55, 12.95
    rings = []
    for j in range(R + 1):
        t = j / R
        y = y0 + (y1 - y0) * t
        r = 0.95 - 0.13 * t ** 1.5
        fade = min(1, t / 0.04, (1 - t) / 0.04)  # the flutes die out at the ends
        ring = []
        for i in range(N):
            a = TAU * i / N
            d = 0.045 * max(0, math.cos(20 * a)) ** 0.6 * fade
            ring.append(shaft.add((r * (1 - d) * math.cos(a), y, r * (1 - d) * math.sin(a))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(N):
            shaft.face([a[i], b[i], b[(i + 1) % N], a[(i + 1) % N]])
    cap = lathe([(0, 12.93), (0.86, 12.93), (0.9, 12.96), (0.9, 13.0), (0.85, 13.03), (0.84, 13.06), (0.9, 13.1), (1.0, 13.16),
                 (1.08, 13.21), (1.12, 13.25), (0, 13.25)], 64)
    cap.merge(bevel_box(2.3, 0.32, 2.3, 0, 13.41, 0, 0.02, 2))
    mb = MB().merge(base).merge(shaft).merge(cap)
    to_obj('column', mb, smooth=True, sharp=0.7, recalc=False)


def fluted_prism(w, d, h, flutes, y0=0.0):
    """A pilaster shaft: a w x d section with `flutes` concave grooves on the front (+z), from y0 to y0 + h."""
    sec = []
    M = flutes * 6
    sec.append((-w / 2, -d / 2))
    for i in range(M + 1):
        x = -w / 2 + 0.06 + (w - 0.12) * i / M
        k = (i % 6) / 6
        groove = math.sin(k * math.pi) * 0.025 if i % 6 else 0
        sec.append((x, d / 2 - groove))
    sec.append((w / 2, -d / 2))
    sec = [(-w / 2, d / 2)] + sec[1:-1] + [(w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)]
    mb = MB()
    bot = [mb.add((x, y0, z)) for x, z in sec]
    top = [mb.add((x, y0 + h, z)) for x, z in sec]
    n = len(sec)
    for i in range(n):
        j = (i + 1) % n
        mb.face([bot[i], bot[j], top[j], top[i]])
    mb.face(list(reversed(bot)))
    mb.face(top)
    return mb


def pilaster(name, h, w=0.7, d=0.22):
    """A fluted pilaster with a moulded base and capital, from y=0 to y=h, against a wall behind it (-z)."""
    mb = MB()
    mb.merge(bevel_box(w + 0.14, 0.18, d + 0.06, 0, 0.09, 0.03, 0.02, 2))
    mb.merge(bevel_box(w + 0.08, 0.06, d + 0.04, 0, 0.21, 0.02, 0.012, 2))
    mb.merge(fluted_prism(w, d, h - 0.6, 5, 0.24))
    mb.merge(bevel_box(w + 0.06, 0.06, d + 0.03, 0, h - 0.33, 0.015, 0.012, 2))
    mb.merge(bevel_box(w + 0.1, 0.1, d + 0.06, 0, h - 0.24, 0.03, 0.015, 2))
    mb.merge(bevel_box(w + 0.18, 0.14, d + 0.1, 0, h - 0.07, 0.05, 0.015, 2))
    to_obj(name, mb, smooth=True, sharp=0.6, recalc=False)


def veranda_column():
    mb = bevel_box(0.3, 0.12, 0.3, 0, 0.06, 0, 0.015, 2)
    mb.merge(lathe([(0, 0.12), (0.14, 0.12), (0.145, 0.15), (0.125, 0.18), (0.11, 0.2), (0.105, 0.24), (0.095, 2.9), (0.092, 3.08),
                    (0.11, 3.1), (0.11, 3.14), (0.095, 3.16), (0.13, 3.2), (0, 3.2)], 28))
    mb.merge(bevel_box(0.27, 0.1, 0.27, 0, 3.26, 0, 0.012, 2))
    to_obj('veranda_column', mb, smooth=True, sharp=0.7, recalc=False)


def cornice():
    """1 m of crown moulding with dentils, against a wall at z=0 projecting +z, from y=0 (bottom) to y=0.62; x from -0.5 to 0.5."""
    prof = [(0, 0), (0.08, 0), (0.08, 0.035), (0.1, 0.05), (0.12, 0.08), (0.12, 0.12), (0.14, 0.12), (0.14, 0.235),
            (0.4, 0.245), (0.4, 0.34), (0.42, 0.34), (0.42, 0.37)]
    for i in range(1, 9):  # cyma recta
        t = i / 8
        prof.append((0.42 + 0.18 * t, 0.37 + 0.18 * (t - math.sin(TAU * t) / TAU)))
    prof += [(0.62, 0.55), (0.62, 0.62), (0, 0.62)]
    mb = MB()
    L = [mb.add((-0.5, y, z)) for z, y in prof]
    R = [mb.add((0.5, y, z)) for z, y in prof]
    n = len(prof)
    for i in range(n - 1):
        mb.face([L[i], R[i], R[i + 1], L[i + 1]])
    for k in range(9):  # dentils
        x = -0.5 + 0.055 + k * 0.111
        mb.merge(bevel_box(0.065, 0.1, 0.1, x, 0.17, 0.19, 0.006, 1))
    to_obj('cornice', mb, smooth=True, sharp=0.5, recalc=False)


def dome():
    """The rotunda's dome (inside surface, normals inward) with 24 x 6 recessed coffers in three steps; the oculus left open."""
    R = 9.4
    ph0 = math.asin(1.7 / R)
    cols, rows = 24, 6
    mb = MB()

    def P(th, ph, r):
        return (r * math.sin(ph) * math.cos(th), r * math.cos(ph), r * math.sin(ph) * math.sin(th))

    def quad(a, b, c, d):
        # orient toward the centre
        ia = [mb.add(p) for p in (a, b, c, d)]
        ax, ay, az = a
        n = Vector(b) - Vector(a)
        n = n.cross(Vector(d) - Vector(a))
        cen = (Vector(a) + Vector(c)) / 2
        if n.dot(-cen) < 0:
            ia = list(reversed(ia))
        mb.face(ia)

    for j in range(rows):
        p0 = ph0 + (math.pi / 2 - ph0) * j / rows
        p1 = ph0 + (math.pi / 2 - ph0) * (j + 1) / rows
        for i in range(cols):
            t0, t1 = TAU * i / cols, TAU * (i + 1) / cols
            rib_t, rib_p = (t1 - t0) * 0.14, (p1 - p0) * 0.14
            inset = [(t0 + rib_t, p0 + rib_p), (t1 - rib_t, p0 + rib_p), (t1 - rib_t, p1 - rib_p), (t0 + rib_t, p1 - rib_p)]
            inset2 = [(t0 + rib_t * 2, p0 + rib_p * 2), (t1 - rib_t * 2, p0 + rib_p * 2), (t1 - rib_t * 2, p1 - rib_p * 2), (t0 + rib_t * 2, p1 - rib_p * 2)]
            outer = [(t0, p0), (t1, p0), (t1, p1), (t0, p1)]
            for k in range(4):  # rib frame, first step wall, step floor, second wall
                a, b = outer[k], outer[(k + 1) % 4]
                c, d = inset[(k + 1) % 4], inset[k]
                quad(P(*a, R), P(*b, R), P(*c, R), P(*d, R))
                quad(P(*inset[k], R), P(*inset[(k + 1) % 4], R), P(*inset[(k + 1) % 4], R + 0.14), P(*inset[k], R + 0.14))
                quad(P(*inset[k], R + 0.14), P(*inset[(k + 1) % 4], R + 0.14), P(*inset2[(k + 1) % 4], R + 0.14), P(*inset2[k], R + 0.14))
                quad(P(*inset2[k], R + 0.14), P(*inset2[(k + 1) % 4], R + 0.14), P(*inset2[(k + 1) % 4], R + 0.28), P(*inset2[k], R + 0.28))
            quad(P(*inset2[0], R + 0.28), P(*inset2[1], R + 0.28), P(*inset2[2], R + 0.28), P(*inset2[3], R + 0.28))
    to_obj('dome', mb, smooth=False, recalc=False, tile=3)


def roof_tile():
    """A half-round terracotta cover tile: 0.36 m long (along x), tapering from 0.075 to 0.06 m radius, 12 mm thick."""
    mb = MB()
    n, m = 10, 4
    outer, inner = [], []
    for j in range(m + 1):
        t = j / m
        x = -0.18 + 0.36 * t
        r = 0.075 - 0.015 * t
        outer.append([mb.add((x, r * math.sin(math.pi * i / n), r * math.cos(math.pi * i / n))) for i in range(n + 1)])
        inner.append([mb.add((x, (r - 0.012) * math.sin(math.pi * i / n), (r - 0.012) * math.cos(math.pi * i / n))) for i in range(n + 1)])
    for j in range(m):
        for i in range(n):
            mb.face([outer[j][i], outer[j][i + 1], outer[j + 1][i + 1], outer[j + 1][i]])
            mb.face([inner[j][i], inner[j + 1][i], inner[j + 1][i + 1], inner[j][i + 1]])
    for j in (0, m):
        for i in range(n):
            mb.face([outer[j][i], inner[j][i], inner[j][i + 1], outer[j][i + 1]])
    to_obj('roof_tile', mb, smooth=True, recalc=True, tile=0.4)


def case_pedestal():
    """The display-case pedestal in case units (2.4 x 3.2 x 2.4; the walkthrough scales it by 0.55): plinth, sunk panels, cornice."""
    mb = MB()
    body = bmesh.new()
    bmesh.ops.create_cube(body, size=1.0)
    for v in body.verts:
        v.co.x *= 2.3
        v.co.y *= 2.6
        v.co.z *= 2.3
        v.co.y += 1.6
    side = [f for f in body.faces if abs(f.normal.y) < 0.5]
    r = bmesh.ops.inset_individual(body, faces=side, thickness=0.22, depth=-0.035)
    mb.merge(bm_to_mb(body))
    body.free()
    mb.merge(sweep_rect([(0, 0.3), (0.06, 0.3), (0.06, 0.25), (0.1, 0.2), (0.14, 0.14), (0.14, 0.0), (0, 0.0)], 2.3, 2.3, 'xz'))
    mb.merge(sweep_rect([(0, 2.9), (0.05, 2.92), (0.09, 2.98), (0.1, 3.04), (0.13, 3.06), (0.15, 3.12), (0.15, 3.2), (0, 3.2)], 2.3, 2.3, 'xz'))
    to_obj('case_pedestal', mb, smooth=True, sharp=0.6, recalc=False)


def stanchion():
    mb = lathe([(0, 0), (0.19, 0), (0.19, 0.015), (0.16, 0.035), (0.09, 0.05), (0.05, 0.07), (0.045, 0.12), (0.055, 0.15), (0.04, 0.18),
                (0.035, 0.8), (0.045, 0.83), (0.035, 0.86), (0.03, 0.9), (0.045, 0.93), (0, 0.93)], 24)
    mb.merge(ellipsoid(0, 1.0, 0, 0.075, 0.075, 0.075, 18, 10))
    to_obj('stanchion', mb, smooth=True, sharp=1.0, recalc=False)


# ================= EXHIBITS AND FURNITURE =================
FW, FH = 2.4 * 0.78, 3.0 * 0.78


def frame(name, k):
    """A carved gilt frame for the standard picture (1.872 x 2.34 m opening): a lip, a cove, a bead, an ogee and an outer roll.
    k scales the moulding (1 = gilt, 1.7 = heavy gilt). Front faces +z, the back at z=0."""
    prof = [(0, 0), (0, 0.06), (0.012, 0.085), (0.03, 0.09), (0.045, 0.075), (0.06, 0.07), (0.075, 0.085), (0.085, 0.1),
            (0.1, 0.115), (0.115, 0.11)]
    for i in range(1, 7):
        t = i / 6
        prof.append((0.115 + 0.11 * t, 0.11 + 0.055 * math.sin(math.pi * t * 0.9)))
    prof += [(0.24, 0.15), (0.255, 0.13), (0.26, 0.1), (0.26, 0.0)]
    prof = [(u * k, v * (1 + (k - 1) * 0.7)) for u, v in prof]
    mb = sweep_rect([(u + 0.03, v) for u, v in prof], FW, FH, 'xy')
    to_obj(name, mb, smooth=True, sharp=0.9, recalc=False)


def bench_oak():
    mb = bevel_box(0.7, 0.1, 1.9, 0, 0.45, 0, 0.02, 3)
    for z in (-0.86, 0.86):
        mb.merge(bevel_box(0.62, 0.08, 0.06, 0, 0.36, z * 0.98, 0.01, 2))
    for x in (-0.28, 0.28):
        mb.merge(bevel_box(0.05, 0.08, 1.72, x, 0.36, 0, 0.01, 2))
        mb.merge(bevel_box(0.04, 0.04, 1.6, x, 0.1, 0, 0.008, 1))
    leg = [(0, 0), (0.03, 0), (0.035, 0.02), (0.025, 0.05), (0.022, 0.12), (0.03, 0.16), (0.022, 0.2), (0.026, 0.33), (0.032, 0.4), (0, 0.4)]
    for x in (-0.28, 0.28):
        for z in (-0.86, 0.86):
            mb.merge(move(lathe(leg, 16), x, 0, z))
    to_obj('bench_oak', mb, smooth=True, sharp=0.8, recalc=False)


def bench_velvet():
    """A tufted velvet cushion (buttoned dimples) on a gilt frame with turned legs."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=10, y_segments=28, size=0.5)
    top = MB()
    for v in bm.verts:
        x, z = v.co.x * 0.64, v.co.y * 1.8 / 1.0
        edge = max(abs(x) / 0.32, abs(z) / 0.9)
        y = 0.56 - 0.05 * max(0, edge - 0.82) / 0.18 * 1.0
        for bx in (-0.16, 0, 0.16):
            for bz in (-0.6, -0.3, 0, 0.3, 0.6):
                d = math.hypot(x - bx, z - bz)
                y -= 0.02 * math.exp(-(d / 0.035) ** 2)
        top.add((x, y, z))
    for f in bm.faces:
        top.face([v.index for v in f.verts])
    bm.free()
    # the cushion's sides and bottom
    sides = bevel_box(0.66, 0.1, 1.84, 0, 0.47, 0, 0.03, 3)
    top.merge(sides)
    to_obj('bench_velvet_top', top, smooth=True, recalc=False)
    fr = bevel_box(0.74, 0.06, 1.94, 0, 0.39, 0, 0.012, 2)
    leg = [(0, 0), (0.025, 0), (0.03, 0.02), (0.02, 0.06), (0.018, 0.2), (0.028, 0.26), (0.022, 0.3), (0.03, 0.36), (0, 0.36)]
    for x in (-0.3, 0.3):
        for z in (-0.85, 0.85):
            fr.merge(move(lathe(leg, 14), x, 0, z))
    to_obj('bench_velvet_frame', fr, smooth=True, sharp=0.8, recalc=False)


def bench_stone():
    mb = bevel_box(0.7, 0.16, 1.9, 0, 0.44, 0, 0.03, 3)
    for z in (-0.7, 0.7):
        mb.merge(bevel_box(0.56, 0.3, 0.32, 0, 0.21, z, 0.025, 2))
        mb.merge(bevel_box(0.62, 0.06, 0.38, 0, 0.03, z, 0.015, 2))
    to_obj('bench_stone', mb, smooth=True, sharp=0.7, recalc=False)


def bust():
    """A generic stand-in bust (no likeness): socle, draped shoulders and chest, neck and an oval head with a hair cap. ~0.92 m."""
    socle = lathe([(0, 0), (0.25, 0), (0.25, 0.04), (0.21, 0.06), (0.14, 0.09), (0.12, 0.12), (0.15, 0.15), (0, 0.15)], 32)
    # chest and shoulders as one turned form cut off flat below, then the neck, an oval head and a hair cap (no likeness)
    chest = lathe([(0, .15), (.22, .15), (.25, .22), (.27, .32), (.26, .4), (.2, .47), (.12, .52), (.07, .545), (0, .55)], 40)
    chest.xf(lambda p: (p[0] * 1.32, p[1], p[2] * .6))
    chest.merge(socle)
    blob('bust', [
        (-.25, .42, 0, .085, 1.3, .8, 1.0),      # shoulders
        (.25, .42, 0, .085, 1.3, .8, 1.0),
        (0, .58, 0, .075, 1.0, 1.5, 1.0),        # neck
        (0, .75, .01, .13, .92, 1.2, 1.02),      # head
        (0, .8, -.025, .128, .98, .95, 1.0),     # hair cap
        (0, .72, .12, .028, .6, 1.4, .8),        # a plain nose ridge
        (-.08, .3, .13, .09, 1.3, 1.1, .45),     # the drape gathered across the chest
    ], .007, 8, .3, chest)



def bust_pedestal():
    """A tall moulded pedestal for the doorway busts (1.1 x 2.6 x 1.1, top at 2.76)."""
    mb = bevel_box(1.0, 2.2, 1.0, 0, 1.3, 0, 0.015, 2)
    mb.merge(sweep_rect([(0, 0.3), (0.06, 0.28), (0.1, 0.22), (0.14, 0.14), (0.14, 0.0), (0, 0.0)], 1.0, 1.0, 'xz'))
    mb.merge(sweep_rect([(0, 2.4), (0.04, 2.42), (0.08, 2.48), (0.1, 2.56), (0.15, 2.6), (0.15, 2.76), (0, 2.76)], 1.0, 1.0, 'xz'))
    to_obj('bust_pedestal', mb, smooth=True, sharp=0.6, recalc=False)


# ================= PEOPLE =================
def people():
    """Mannequin parts with their origins at the joints the walkthrough animates (makePerson): torso (body space), head
    (pivot at the top of the neck), upper arm (shoulder), fore arm with hand (elbow), thigh (hip), shin with foot (knee).
    And the cartoon visitor's head and hair (pivot at the top of the neck). All faceless and generic."""
    # a turned core (pelvis, waist, chest, neck), flattened front to back, with shoulder caps fused on
    core = lathe([(0, .8), (.15, .82), (.175, .9), (.165, .98), (.135, 1.08), (.14, 1.16), (.17, 1.28), (.195, 1.4), (.19, 1.46),
                  (.13, 1.52), (.06, 1.55), (.055, 1.66), (0, 1.67)], 40)
    core.xf(lambda p: (p[0], p[1], p[2] * .74))
    blob('m_torso', [(-.175, 1.44, 0, .075, 1.2, .8, 1.0), (.175, 1.44, 0, .075, 1.2, .8, 1.0)], .009, 10, .3, core)

    head = ellipsoid(0, 0.1, 0.0, 0.1, 0.135, 0.11, 28, 18)
    head.xf(lambda p: (p[0] * (1 - 0.12 * max(0, -(p[1] - 0.06)) / 0.12), p[1], p[2] + 0.012 * max(0, p[2]) / 0.11 * (1 - abs(p[1] - 0.06) / 0.14)))
    to_obj('m_head', head, smooth=True, recalc=False, tile=0.5)
    ua = capsule(0.056, 0.045, 0.27, 20, 6)
    to_obj('m_upper_arm', ua, smooth=True, recalc=False, tile=0.5)
    fa = capsule(0.044, 0.033, 0.25, 18, 5)
    hand = ellipsoid(0, -0.33, 0.005, 0.034, 0.06, 0.022, 14, 10)
    thumb = ellipsoid(0.03, -0.3, 0.012, 0.012, 0.03, 0.012, 10, 6)
    fa.merge(hand).merge(thumb)
    to_obj('m_fore_arm', fa, smooth=True, recalc=False, tile=0.5)
    th = capsule(0.08, 0.058, 0.42, 22, 6)
    to_obj('m_thigh', th, smooth=True, recalc=False, tile=0.5)
    sh = capsule(0.057, 0.042, 0.39, 20, 6)
    blob('m_shin', [(0, -0.43, -0.05, 0.05, 0.95, 0.6, 2.0), (0, -0.41, 0.0, 0.048, 0.95, 0.9, 1.0)], 0.007, 4, 0.35, sh)
    # the cartoon visitor: a big round head with ears and a small chin, and a hair cap with a fringe
    blob('c_head', [
        (0, 0.17, 0, 0.165, 1.0, 1.02, 0.96),
        (0, 0.08, -0.07, 0.08, 1.1, 0.75, 0.85),   # chin (forward is -z)
        (-0.158, 0.16, 0, 0.038, 0.6, 1.0, 1.0),   # ears
        (0.158, 0.16, 0, 0.038, 0.6, 1.0, 1.0),
        (0, 0.145, -0.155, 0.024, 1.0, 1.0, 1.0),  # nose
    ], 0.007, 5, 0.35)
    blob('c_hair', [
        (0, 0.26, 0.02, 0.172, 1.0, 0.62, 1.0),
        (0, 0.2, 0.06, 0.168, 1.0, 0.85, 0.9),
        (0.05, 0.3, -0.12, 0.075, 1.5, 0.45, 0.8),  # fringe swept to one side
    ], 0.007, 5, 0.35)



# ================= TREES =================
def palm():
    """A coconut palm: a gently bending ringed trunk (top at (1.4, 9, 0)), 14 fronds of drooping leaflets, a cluster of nuts."""
    tr = MB()
    N, R = 12, 40
    rings = []
    for j in range(R + 1):
        t = j / R
        c = ((1 - t) ** 2 * 0 + 2 * (1 - t) * t * 0.25 + t * t * 1.4, 9 * t, 0)
        r = (0.24 - 0.1 * t) * (1 + 0.06 * math.sin(t * 130)) + (0.08 * (1 - t) ** 8)
        rings.append([tr.add((c[0] + r * math.cos(TAU * i / N), c[1], c[2] + r * math.sin(TAU * i / N))) for i in range(N)])
    for a, b in zip(rings, rings[1:]):
        for i in range(N):
            tr.face([a[i], b[i], b[(i + 1) % N], a[(i + 1) % N]])
    to_obj('palm_trunk', tr, smooth=True, recalc=False)
    fr = MB()
    top = Vector((1.4, 9.0, 0))
    for k in range(14):
        a = k / 14 * TAU + random.uniform(-0.12, 0.12)
        Lf = random.uniform(3.4, 4.3)
        lift, droop = random.uniform(0.5, 1.0), random.uniform(2.0, 2.9)
        d = Vector((math.cos(a), 0, math.sin(a)))
        side = Vector((-d.z, 0, d.x))
        pts = [top + d * (t * Lf) + Vector((0, math.sin(t * math.pi * 0.55) * lift - t * t * droop, 0)) for t in [i / 24 for i in range(25)]]
        for i in range(24):  # the rachis
            p0, p1 = pts[i], pts[i + 1]
            w = 0.03 * (1 - i / 24) + 0.008
            q = [p0 - side * w, p0 + side * w, p1 + side * w * 0.9, p1 - side * w * 0.9]
            fr.face([fr.add(tuple(v)) for v in q])
        for i in range(2, 24):  # leaflets hang down and out from both sides
            p = pts[i]
            t = i / 24
            ll = 0.75 * math.sin(math.pi * min(1, t * 1.05 + 0.05)) ** 0.6 + 0.12
            for s in (-1, 1):
                tip = p + side * s * ll * 0.8 + Vector((0, -ll * 0.55, 0)) + d * ll * 0.25
                base0, base1 = p - d * 0.03, p + d * 0.03
                mid = (p + tip) / 2 + Vector((0, 0.04, 0))
                ia = [fr.add(tuple(v)) for v in (base0, base1, mid + d * 0.025, tip, mid - d * 0.025)]
                fr.face([ia[0], ia[1], ia[2], ia[4]])
                fr.face([ia[4], ia[2], ia[3]])
    to_obj('palm_fronds', fr, smooth=True, recalc=False)
    nuts = MB()
    for i in range(6):
        nuts.merge(ellipsoid(1.4 + math.cos(i) * 0.24, 8.75 - (i % 2) * 0.12, math.sin(i) * 0.24, 0.13, 0.15, 0.13, 12, 8))
    to_obj('palm_nuts', nuts, smooth=True, recalc=False)


def frangipani():
    """A frangipani (araliya): a smooth forking grey trunk (skin modifier), rosettes of long curved leaves at the tips and
    clusters of five-petalled white flowers with yellow centres (vertex colours)."""
    me = bpy.data.meshes.new('frang_wood')
    verts, edges, radii = [], [], []
    tips = []

    def add(p, r):
        verts.append(B(p))
        radii.append(r)
        return len(verts) - 1

    def grow(i0, p, d, length, r, depth):
        e = Vector(p) + Vector(d) * length
        mid = (Vector(p) + e) / 2 + Vector((random.uniform(-0.08, 0.08), 0.05, random.uniform(-0.08, 0.08)))
        im = add(tuple(mid), r * 0.86)
        ie = add(tuple(e), r * 0.72)
        edges.extend([(i0, im), (im, ie)])
        if depth == 0:
            tips.append(e)
            return
        n = 3 if depth == 2 else 2
        for k in range(n):
            a = k / n * TAU + random.uniform(0, 1.2)
            nd = Vector((math.cos(a) * 0.8, 0.85 + random.uniform(0, 0.35), math.sin(a) * 0.8)).normalized()
            grow(ie, tuple(e), tuple(nd), length * 0.72, r * 0.7, depth - 1)

    root = add((0, 0, 0), 0.17)
    grow(root, (0, 0, 0), (0, 1, 0), 1.4, 0.15, 2)
    me.from_pydata(verts, edges, [])
    ob = bpy.data.objects.new('frang_wood', me)
    bpy.context.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN')
    for i, sv in enumerate(me.skin_vertices[0].data):
        sv.radius = (radii[i], radii[i])
    me.skin_vertices[0].data[root].use_root = True
    ob.modifiers.new('sub', 'SUBSURF').levels = 1
    me.shade_smooth()
    lv = MB()
    fl = MB()
    for tp in tips:
        for j in range(11):  # a rosette of long leaves, curving up then out
            a = j / 11 * TAU + random.uniform(-0.2, 0.2)
            d = Vector((math.cos(a), 0, math.sin(a)))
            side = Vector((-d.z, 0, d.x))
            L = random.uniform(0.7, 0.95)
            prev = None
            for i in range(7):
                t = i / 6
                c = tp + d * (L * t) + Vector((0, 0.35 * math.sin(t * 2.2) * L - 0.1 * t * t, 0))
                w = 0.13 * math.sin(math.pi * min(1, t * 0.95 + 0.05)) + 0.005
                row = (lv.add(tuple(c - side * w)), lv.add(tuple(c + Vector((0, 0.015, 0)))), lv.add(tuple(c + side * w)))
                if prev:
                    lv.face([prev[0], row[0], row[1], prev[1]])
                    lv.face([prev[1], row[1], row[2], prev[2]])
                prev = row
        for j in range(12):  # flowers: five petals round a small centre
            o = tp + Vector((random.uniform(-0.22, 0.22), random.uniform(0.1, 0.26), random.uniform(-0.22, 0.22)))
            rot = random.uniform(0, TAU)
            cen = fl.add(tuple(o + Vector((0, 0.012, 0))))
            for p in range(5):
                a = rot + p / 5 * TAU
                d = Vector((math.cos(a), 0.25, math.sin(a))).normalized()
                sd = Vector((-math.sin(a), 0, math.cos(a)))
                pts = [o, o + d * 0.035 + sd * 0.03, o + d * 0.075 + sd * 0.012, o + d * 0.07 - sd * 0.02]
                ia = [fl.add(tuple(v)) for v in pts]
                fl.face([ia[0], ia[1], ia[2], ia[3]], col=(1.0, 0.98, 0.93))
                fl.face([cen, ia[0], ia[3]], col=(0.95, 0.76, 0.3))
    to_obj('frang_leaves', lv, smooth=True, recalc=False)
    to_obj('frang_flowers', fl, smooth=True, recalc=False, colors=True)


def export(fname, names):
    bpy.ops.object.select_all(action='DESELECT')
    for n in names:
        bpy.data.objects[n].select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, fname), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_materials='NONE', export_texcoords=True, export_normals=True,
                              export_vertex_color='ACTIVE')
    print('exported', fname, os.path.getsize(os.path.join(OUT, fname)) // 1024, 'KB')


bpy.ops.wm.read_factory_settings(use_empty=True)
column(); pilaster('pilaster_rot', 7.8); pilaster('pilaster_hall', 5.82, 0.7, 0.2); veranda_column(); cornice(); dome(); roof_tile(); case_pedestal(); stanchion()
export('arch.glb', ['column', 'pilaster_rot', 'pilaster_hall', 'veranda_column', 'cornice', 'dome', 'roof_tile', 'case_pedestal', 'stanchion'])
frame('frame_gilt', 1.0); frame('frame_heavy', 1.6); bench_oak(); bench_velvet(); bench_stone(); bust(); bust_pedestal()
export('furniture.glb', ['frame_gilt', 'frame_heavy', 'bench_oak', 'bench_velvet_top', 'bench_velvet_frame', 'bench_stone', 'bust', 'bust_pedestal'])
people()
export('people.glb', ['m_torso', 'm_head', 'm_upper_arm', 'm_fore_arm', 'm_thigh', 'm_shin', 'c_head', 'c_hair'])
palm(); frangipani()
export('trees.glb', ['palm_trunk', 'palm_fronds', 'palm_nuts', 'frang_wood', 'frang_leaves', 'frang_flowers'])
