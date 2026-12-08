# House gallery source

`house-gallery.blend` is the editable Blender source. It contains the separate
architecture, wall, floor, ceiling, opening, trim, display, lighting, furniture,
and detail collections. The original default scene is preserved in the file;
the environment is in the `House Gallery` scene.

The website loads `public/models/house-gallery/house-gallery.glb`. The exported
meshes are consolidated by collection and material. The source was saved before
consolidation so architectural elements remain individually editable.

`public/models/house-gallery/mounts.json` is exported alongside the model and
drives the interactive screens. Mounts use Three.js coordinates and radians.
Change the Blender frame/reference transforms and regenerate this file together;
do not independently move the React screens. Screen size is 4.4 × 2.475 metres,
with a consistent centre height of 2.65 metres, outside doorway clearances.

Oak and plaster have packed base colour, roughness, and tangent-space normal
maps (1024 and 512 pixels respectively), embedded as PNG in the GLB. They are
procedurally authored surface textures, not scanned materials. UVs use metre
scale. No external texture or geometry decoder is required.

Editable area-light rigs remain in Blender. The web uses environment lighting,
one shadow-casting daylight light, and five unshadowed room lights. No baked
lightmap or ambient-occlusion render has been made. Builds, render previews,
screenshots, browser checks, and automated validation were not run for this task.

The existing project content, video paths, focus UI, glow, particles, scroll
chapters, and Island links remain in React. Actual demo recordings must still be
provided at the existing `/videos/projects/<slug>.mp4` paths.
