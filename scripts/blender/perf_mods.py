# The Blender-side performance fixes (performance-review.md §4), run on a loaded scene before export:
# 1. the far trees: the shared StylTree wood mesh decimated to 35% and every other leaf card removed (all 64 far trees,
#    and the realistic trees' far LOD on the page, use these two meshes)
# 2. the very dense pediment lettering, owl relief and rim (and the futuristic emblem's owl) decimated to about a third
# 3. the library's small repeated parts (balusters, shelf boards and uprights, drawers, rungs, chair parts, columns,
#    beams, window bars, pendants) joined per material; tables, books, floors and named parts stay separate
import bpy, bmesh, re, random
rep = {}

def decimated_copy(me, ratio, name):
    """a decimated copy of a (shared) mesh: decimate on a temporary object and keep the result"""
    tmp = bpy.data.objects.new('_tmp_dec', me); bpy.context.scene.collection.objects.link(tmp)
    m = tmp.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = ratio; m.use_collapse_triangulate = False
    dg = bpy.context.evaluated_depsgraph_get(); new = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); new.name = name; return new

# 1. the far trees: one shared wood and one shared leaf mesh for all 64 (and the realistic trees' far LOD on the page)
wood = bpy.data.meshes.get('StylTree_Wood'); leaves = bpy.data.meshes.get('StylTree_Leaves')
if wood and leaves:
    users = [o for o in bpy.data.objects if o.type == 'MESH' and o.data in (wood, leaves)]
    w2 = decimated_copy(wood, 0.35, 'StylTree_Wood_lite')
    l2 = leaves.copy(); l2.name = 'StylTree_Leaves_lite'
    bm = bmesh.new(); bm.from_mesh(l2); bm.faces.ensure_lookup_table()
    seen, islands = set(), []
    for f in bm.faces:   # leaf cards are separate islands: keep every other one
        if f.index in seen: continue
        stack, isl = [f], []
        while stack:
            g = stack.pop()
            if g.index in seen: continue
            seen.add(g.index); isl.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: stack.append(h)
        islands.append(isl)
    random.seed(7); drop = [f for i, isl in enumerate(islands) if i % 2 == 1 for f in isl]
    bmesh.ops.delete(bm, geom=drop, context='FACES'); bm.to_mesh(l2); bm.free()
    for o in users: o.data = w2 if o.data == wood else l2
    w2.name, l2.name = 'StylTree_Wood', 'StylTree_Leaves'   # the page looks the far meshes up by these names
    rep['far_trees'] = {'wood_faces': [len(wood.polygons), len(w2.polygons)], 'leaf_cards': [len(islands), len(islands) - len(islands) // 2], 'objects': len(users)}

# 2. the very dense lettering and relief on the pediment (applied on export: export_apply=True)
for name, ratio in [('Pediment_Plaque_Lettering', 0.3), ('Pediment_Plaque_Mark', 0.35), ('Pediment_Plaque_Rim', 0.3), ('Pediment_Emblem_Owl', 0.35)]:
    o = bpy.data.objects.get(name)
    if o and o.type == 'MESH':
        m = o.modifiers.new('perf_decimate', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = ratio
        rep.setdefault('decimated', []).append([name, ratio])

# 3. the library's many small parts, joined per material (tables, books, floors and named parts stay separate)
JOIN = [r'^Rail_[ENS]_Bal\d+', r'^Shelf_.+_Upright\d+', r'^Shelf_.+_Board\d+', r'^Catalogue_Drawer_\d+_\d+', r'^Ladder_Rung_\d+',
        r'^Mezz_Column_', r'^Lib_CeilBeam_\d+', r'^Lib_Window_Transom_\d+', r'^Lib_Window_Mullion_\d+', r'^Chair_.+_(Seat|Back)$', r'^Pendant_(Cord|Glass)_\d+']
lib = bpy.data.collections.get('03_Library')
groups = {}
if lib:
    for o in lib.all_objects:
        if o.type != 'MESH' or not o.material_slots or len(o.material_slots) != 1: continue
        for i, pat in enumerate(JOIN):
            if re.search(pat, o.name):
                groups.setdefault((i, o.material_slots[0].material.name if o.material_slots[0].material else ''), []).append(o); break
    joined = 0
    for (i, mat), objs in groups.items():
        if len(objs) < 2: continue
        act = objs[0]
        # world matrices computed from the parent chain: objects in an excluded collection are not evaluated, so their
        # matrix_world can be stale (that stacked every part of a group on one spot)
        def world(o):
            return world(o.parent) @ o.matrix_parent_inverse @ o.matrix_basis if o.parent else o.matrix_basis.copy()
        inv = world(act).inverted()
        bm = bmesh.new()
        for o in objs:   # merge the mesh data directly (no editor context needed), in the first object's space
            tmp = o.data.copy(); tmp.transform(inv @ world(o)); bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
        me = bpy.data.meshes.new(act.data.name + '_joined'); bm.to_mesh(me); bm.free()
        me.materials.append(act.material_slots[0].material)
        act.data = me
        for o in objs[1:]: bpy.data.objects.remove(o, do_unlink=True)
        act.name = 'Lib_' + re.sub(r'[^A-Za-z]+', '_', JOIN[i]).strip('_') + '_' + (mat or 'mat')
        joined += len(objs) - 1
    rep['library_joined'] = {'groups': len([g for g in groups.values() if len(g) > 1]), 'objects_removed': joined}

