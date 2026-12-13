# Blender fixes from performance-review.md, applied in memory (the .blend is never saved), then the user's own export.
import bpy, bmesh, re, sys, json, random
args = sys.argv[sys.argv.index('--') + 1:]
out_dir, report_path = args[0], args[1]
ns = {}
exec(open('/Users/kasunwickramanayake/Documents/CSP Museum/csp_export_optimized.py').read(), ns)
ns['SECTIONS'] = {"01_Entrance": "entrance", "03_Library": "library"}   # only the parts changed here
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'perf_mods.py')).read())
rep['export'] = ns['export_all'](out_dir)
json.dump(rep, open(report_path, 'w'), indent=1)
