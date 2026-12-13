# Round-trip a museum .glb through Blender with the same fixes and the user's export settings (csp_export_optimized.py).
import bpy, sys, json
args = sys.argv[sys.argv.index('--') + 1:]
src, dst, report_path = args[0], args[1], args[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
# the mods look for these collections; an imported file has none, so put everything in both names
c = bpy.data.collections.new('03_Library'); bpy.context.scene.collection.children.link(c)
for o in list(bpy.context.scene.objects): c.objects.link(o)
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'perf_mods.py')).read())
kw = dict(filepath=dst, export_format="GLB", export_apply=True, export_yup=True, export_lights=False, export_cameras=False,
          export_image_format="WEBP", export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
          export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=12,
          export_animations=False, export_vertex_color="ACTIVE", export_image_quality=80)
bpy.ops.export_scene.gltf(**kw)
json.dump(rep, open(report_path, 'w'), indent=1)
