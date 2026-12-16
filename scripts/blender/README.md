# Blender performance fixes

Never run on the originals: Blender opens the file, applies the fixes in memory and exports; nothing is saved.

- From the export copy (as `csp_export_optimized.py` is meant to be run), exporting the entrance and the library:

      /Applications/Blender.app/Contents/MacOS/Blender -b "…/CSP Museum/_export_museum.blend" \
        --python scripts/blender/perf_export.py -- OUT_DIR OUT_DIR/report.json

- On an existing museum .glb (a round trip with the same fixes and the same export settings):

      /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --python scripts/blender/perf_roundtrip.py -- IN.glb OUT.glb report.json

Then, as for any new export: `python3 scripts/optimize-glb.py OUT.glb design/museum/<v>/<area>.glb --bark design/museum/assets/textures`
and, for the entrance, the phone copy with `--max 512`.
For the rooms (not the entrance), then share the textures they have in common, per version:
`cd design/museum && python3 ../../scripts/glb-tools.py share <v> shared/textures $(cd <v> && ls rotunda.glb library.glb hall-*.glb ancient-props.glb)`
(the file names are relative to `<v>`; it also rewrites `<v>/textures.json`).

Better still: make these changes in the .blend files themselves, so every future export has them.
