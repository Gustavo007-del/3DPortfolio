# House PBR textures

Downloaded 1K JPEG maps from Poly Haven. Assets are CC0:

- https://polyhaven.com/a/wood_floor
- https://polyhaven.com/a/wood_table_001
- https://polyhaven.com/a/painted_plaster_wall
- https://polyhaven.com/a/fabric_pattern_07
- https://polyhaven.com/a/metal_plate

Each folder contains colour (`diff.jpg`), OpenGL normal (`nor_gl.jpg`), and
roughness (`rough.jpg`) maps. Bronze and graphite use only the surface maps to
preserve their designed colour. Runtime settings live in
`components/Space/houseMaterials.ts`. The embedded Blender materials remain as
fallbacks while these local textures load progressively. These overrides apply
to the website; the editable Blender source retains its previous materials.
