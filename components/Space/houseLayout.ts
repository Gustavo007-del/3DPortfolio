export const ROOMS = [
  { x: 0, z: 6, name: "The living room" },
  { x: 0, z: -8, name: "The study" },
  { x: 14, z: -8, name: "The studio" },
  { x: 14, z: -22, name: "The library" },
  { x: 0, z: -22, name: "The garden room" },
];
export const HOUSE_SCALE = 1.3;
export const roomFor = (index: number) => { const room = ROOMS[Math.min(ROOMS.length - 1, Math.floor(index / 2))]; return { ...room, x: room.x * HOUSE_SCALE, z: room.z * HOUSE_SCALE }; };
export const cabinetLocations = [
  { name: "Living room cupboard", x: -8.69, z: 1.55, rotation: Math.PI/2, width: 1.65, height: 1.84 },
  { name: "Study sideboard", x: -8.69, z: -11.4, rotation: Math.PI/2, width: 2.45, height: .92 },
];
export const interactiveStands: Record<"map"|"book"|"projector"|"telephone", [number,number,number]> = {
  map: [-6.8,0,-16.7],
  book: [21.2,0,-36.45],
  projector: [4,0,-17.65],
  telephone: [-7.4,0,-26.4],
};
const standPositions = Object.values(interactiveStands);
export function safeHousePosition(x: number, z: number) {
  if (Math.abs(x-5)<.78 && z < -36 && z > -39) return true;
  if (x>1.5 && x<8.5 && z < -38.1 && z > -44.4) {
    if (x<3.4 && z < -41.2 && z > -44.1) return false;
    // Terracotta planters at the outer corners of the paved terrace.
    if (Math.hypot(x-8.16,z+43.46)<.62 || Math.hypot(x-1.86,z+44.31)<.72 ||
        Math.hypot(x-2.46,z+44.46)<.5) return false;
    return ![-1,-6].some(offset => Math.abs(z-(-37.7+offset))<.31 && Math.abs(Math.abs(x-5)-2.9)<.31);
  }
  for (const [cx,,cz] of standPositions) {
    if (Math.abs(x-cx)<1 && z>cz-.65 && z<cz+1.25) return false;
  }
  for (const cabinet of cabinetLocations) {
    // Both cabinets face east. Allow clearance for the full door swing.
    if (Math.abs(z - cabinet.z) < cabinet.width / 2 + .22 &&
        x > cabinet.x - .55 && x < cabinet.x + .56 + cabinet.width / 2) return false;
  }
  // Furniture footprints are authored in the Blender model, in world metres.
  // Expand each by the camera's personal-space radius before testing walking.
  for (const room of ROOMS) {
    const cx = room.x * HOUSE_SCALE, cz = room.z * HOUSE_SCALE;
    if (room === ROOMS[0]) {
      if (x > -2 && x < 5 && z > 8.2 && z < 10.4) return false;
      if (x > 2.8 && x < 5 && z > 9.9 && z < 11.7) return false;
      if (x > -.4 && x < 2.8 && z > 10.7 && z < 12.7) return false;
      if (Math.hypot(x - 6, z - 14) < 1) return false;
      continue;
    }
    if (Math.abs(x - (cx - 5.5)) < 2.4 && Math.abs(z - (cz + 4.8)) < 1.3) return false;
    if (Math.abs(x - (cx - 5.5)) < 1.5 && Math.abs(z - (cz + 2.7)) < 1) return false;
  }
  x /= HOUSE_SCALE; z /= HOUSE_SCALE;
  return ROOMS.some(room => Math.abs(x - room.x) < 6.3 && Math.abs(z - room.z) < 6.3) || ROOMS.some((a, i) => {
    const b = ROOMS[i + 1]; if (!b) return false;
    return a.x === b.x ? Math.abs(x - a.x) < 2.1 && z > Math.min(a.z, b.z) && z < Math.max(a.z, b.z) : Math.abs(z - a.z) < 2.1 && x > Math.min(a.x, b.x) && x < Math.max(a.x, b.x);
  });
}
