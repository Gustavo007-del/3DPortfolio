import * as THREE from "three";

const finishes = [
  { names: ["Smoked oak / satin"], asset: "wood_floor", repeat: 2.35, strength: 0.35, colour: true },
  { names: ["Walnut furniture"], asset: "wood_table_001", repeat: 2, strength: 0.2, colour: true },
  { names: ["Warm mineral plaster", "Limewash ceiling"], asset: "painted_plaster_wall", repeat: 2, strength: 0.16, colour: true },
  { names: ["Natural linen"], asset: "fabric_pattern_07", repeat: 6, strength: 0.3, colour: true },
  { names: ["Brushed champagne bronze", "Display graphite"], asset: "metal_plate", repeat: 3, strength: 0.06, colour: false },
];

/** Keep the embedded GLB visible while local PBR maps load progressively. */
export function applyHouseMaterials(scene: THREE.Object3D) {
  let disposed = false;
  const loader = new THREE.TextureLoader();
  const owned = new Set<THREE.Texture>();
  const restore: Array<() => void> = [];
  const materials = new Set<THREE.MeshStandardMaterial>();
  scene.traverse(object => {
    if (object instanceof THREE.Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material instanceof THREE.MeshStandardMaterial) materials.add(material);
    }
  });
  for (const finish of finishes) {
    const targets = [...materials].filter(material => finish.names.includes(material.name));
    if (!targets.length) continue;
    const maps = finish.colour ? ["diff", "nor_gl", "rough"] : ["nor_gl", "rough"];
    const pending = maps.map(map => loader.loadAsync(`/textures/house/${finish.asset}/${map}.jpg`).then(texture => {
      if (disposed) { texture.dispose(); return texture; }
      owned.add(texture); texture.flipY = false;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(finish.repeat, finish.repeat); texture.anisotropy = 4;
      texture.colorSpace = map === "diff" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return texture;
    }));
    void Promise.allSettled(pending).then(results => {
      if (disposed) return;
      if (results.some(result => result.status === "rejected")) {
        for (const result of results) if (result.status === "fulfilled") { owned.delete(result.value); result.value.dispose(); }
        return; // Preserve the original material if any map is unavailable.
      }
      const textures = results.map(result => (result as PromiseFulfilledResult<THREE.Texture>).value);
      for (const material of targets) {
        const original = { map: material.map, normalMap: material.normalMap, roughnessMap: material.roughnessMap, normalScale: material.normalScale.clone(), color: material.color.clone(), roughness: material.roughness };
        restore.push(() => { Object.assign(material, original); material.needsUpdate = true; });
        if (finish.colour) { material.map = textures[0]; material.color.set("#ffffff"); }
        material.normalMap = textures[finish.colour ? 1 : 0];
        material.roughnessMap = textures[finish.colour ? 2 : 1];
        material.normalScale.setScalar(finish.strength);
        material.roughness = finish.colour ? 0.9 : 0.5;
        material.needsUpdate = true;
      }
    });
  }
  return () => {
    disposed = true;
    restore.forEach(reset => reset());
    owned.forEach(texture => texture.dispose());
  };
}
