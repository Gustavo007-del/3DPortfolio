"use client";
import { useEffect, useMemo } from "react";
import { makeGardenRelief } from "./gardenRelief";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { ROOMS, HOUSE_SCALE } from "./houseLayout";
import { useLoader } from "@react-three/fiber";
import { applyHouseMaterials } from "./houseMaterials";

// Project each backdrop fragment back onto the living-room glazing.
// This also clips the depth-displaced edges when seen from the side hall.
const clipToLivingWindow: THREE.MeshBasicMaterial["onBeforeCompile"] = shader => {
  shader.vertexShader = "varying vec3 gardenWorld;\n" + shader.vertexShader.replace(
    "#include <project_vertex>",
    "#include <project_vertex>\ngardenWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
  );
  shader.fragmentShader = "varying vec3 gardenWorld;\n" + shader.fragmentShader.replace(
    "#include <clipping_planes_fragment>",
    `#include <clipping_planes_fragment>
    vec3 ray = gardenWorld - cameraPosition;
    if (ray.z <= 0.0 || cameraPosition.z >= 16.9 || abs(cameraPosition.x) > 9.1) discard;
    vec3 opening = cameraPosition + ray * ((16.9 - cameraPosition.z) / ray.z);
    if (abs(opening.x) > 9.0 || opening.y < 0.0 || opening.y > 8.94) discard;`
  );
};

export default function GalleryArchitecture() {
  const { scene } = useGLTF("/models/house-gallery/living-room-open.glb");
  const garden = useLoader(THREE.TextureLoader, "/gallery-photos/living-room-garden.webp");
  const ground = useLoader(THREE.TextureLoader, "/gallery-photos/garden-ground.webp");
  useEffect(() => {
    ground.colorSpace = THREE.SRGBColorSpace;
    ground.wrapS = ground.wrapT = THREE.RepeatWrapping;
    ground.repeat.set(8, 6);
    ground.anisotropy = 4;
    ground.needsUpdate = true;
  }, [ground]);
  const relief = useMemo(() => makeGardenRelief(garden.image.width / garden.image.height), [garden]);
  useEffect(() => () => relief.dispose(), [relief]);
  useEffect(() => {
    garden.colorSpace = THREE.SRGBColorSpace;
    garden.needsUpdate = true;
  }, [garden]);
  useEffect(() => {
    // Open the centre bay of the studio window onto the adjoining glass hall.
    // The GLB batches wall, sill and mullion geometry across multiple rooms.
    const materials = new Set<THREE.MeshStandardMaterial>();
    scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        // Exterior batches have origins beyond the south glazing (z = 16.9).
        // GLTFLoader converts spaces in Blender node names to underscores.
        const nodeName = object.name.replace(/_/g, " ");
        if (/^(Decorative photo frame|Leaf cluster|Trunk)/.test(nodeName) || (object.position.z > 17 && /^(South lawn|Stepping stone)/.test(nodeName))) {
          object.visible = false;
        }
        for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (mat.transparent && /glass|glazing/i.test(mat.name)) mat.depthWrite = false;
            materials.add(mat);
          }
        }
      }
    });
    const restores: Array<() => void> = [];
    for (const material of materials) {
      const previous = material.onBeforeCompile;
      material.onBeforeCompile = function(shader, renderer) {
        previous.call(this, shader, renderer);
        shader.vertexShader = 'varying vec3 vStudioWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvStudioWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = 'varying vec3 vStudioWorld;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (abs(vStudioWorld.x - 18.2) < 2.5 && abs(vStudioWorld.z + 1.3) < 0.35 && vStudioWorld.y > 0.01 && vStudioWorld.y < 4.7) discard;\nif (abs(vStudioWorld.x - 5.0) < 1.065 && abs(vStudioWorld.z + 37.7) < 0.5 && vStudioWorld.y >= -0.005 && vStudioWorld.y < 3.46) discard;');
      };
      material.needsUpdate = true;
      restores.push(() => { material.onBeforeCompile = previous; material.needsUpdate = true; });
    }
    return () => restores.forEach(restore => restore());
  }, [scene]);
  useEffect(() => applyHouseMaterials(scene), [scene]);
  useEffect(() => {
    scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        const scenic = object.name.includes("Vista landscape") || object.name.includes("Vista setting sun");
        object.receiveShadow = !scenic; object.castShadow = !scenic; object.frustumCulled = true;
      }
    });
  }, [scene]);
  // Cached useGLTF assets remain shared across route mounts; R3F must not dispose them.
  return <>
    <primitive object={scene} dispose={null} />
    <mesh position={[0, -0.035, 21.45]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
      <planeGeometry args={[24, 9]} />
      <meshBasicMaterial map={ground} toneMapped={false} onBeforeCompile={clipToLivingWindow} />
    </mesh>
    <mesh geometry={relief} raycast={() => {}}>
      <meshBasicMaterial map={garden} toneMapped={false} onBeforeCompile={clipToLivingWindow} />
    </mesh>
    {ROOMS.map(room => <pointLight key={room.name} position={[room.x * HOUSE_SCALE, 5.3, room.z * HOUSE_SCALE]} color="#ffe8cd" intensity={24} distance={16} decay={2} />)}
  </>;
}
