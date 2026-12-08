import { MathUtils, PlaneGeometry } from "three";

// Photo UVs start at the bottom left. Feather transitions so a moving viewer
// sees a continuous surface around the fine leaf edges and the daybed legs.
function region(u: number, v: number, x: number, y: number, w: number, h: number) {
  const radius = ((u - x) / w) ** 2 + ((v - y) / h) ** 2;
  return 1 - MathUtils.smoothstep(radius, 0.52, 1.12);
}

export function makeGardenRelief(aspect: number) {
  const width = 25;
  const height = width / aspect;
  const geometry = new PlaneGeometry(width, height, 104, 60);
  const { position, uv } = geometry.attributes;
  // Reproject along rays from the entrance view. This preserves the photo's
  // composition there while producing perspective parallax from other views.
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const lawnDepth = MathUtils.smoothstep(v, 0, 0.34);
    let depth = 19 + 7 * lawnDepth;
    const canopy = region(u, v, 0.74, 0.78, 0.59, 0.55);
    depth -= canopy * 2.2;
    const bed = region(u, v, 0.61, 0.23, 0.24, 0.135);
    depth = MathUtils.lerp(depth, 21.8, bed);
    const foreground = region(u, v, 0.015, 0.80, 0.32, 0.59);
    depth = MathUtils.lerp(depth, 18.2, foreground);
    const scale = (depth - 3.1) / (18.2 - 3.1);
    position.setXYZ(i, 2.6 + ((0.5 - u) * width - 2.6) * scale,
      2.65 + (5.35 + (v - 0.5) * height - 2.65) * scale, depth);
  }
  geometry.computeBoundingSphere();
  return geometry;
}
