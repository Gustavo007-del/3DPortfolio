"use client";
import { useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { ROOMS, HOUSE_SCALE } from "./houseLayout";
import { toHouse } from "./alpenglow/world";
import { site } from "./alpenglow/site";
import { applyHouseMaterials } from "./houseMaterials";

export default function GalleryArchitecture({inside}:{inside:boolean}) {
  const { scene } = useGLTF("/models/house-gallery/living-room-open.glb");
  useEffect(() => {
    // Open the centre bay of the studio window onto the adjoining glass hall.
    // The GLB batches wall, sill and mullion geometry across multiple rooms.
    const materials = new Set<THREE.MeshStandardMaterial>();
    scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        // The old scenic window, including its sill and curtain, extended through the entry wall.
        // GLTFLoader converts spaces in Blender node names to underscores.
        const nodeName = object.name.replace(/_/g, " ");
        if (/^(Decorative photo frame|Leaf cluster|Trunk|South lawn|Stepping stone|Vista landscape|Vista setting sun|Panoramic window|Ivory curtain|Window bronze mullion|Deep oak window sill)/.test(nodeName)) {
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
        shader.uniforms.toHouse = {value:toHouse};
        shader.vertexShader = 'uniform mat4 toHouse; varying vec3 vStudioWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvStudioWorld = (toHouse * modelMatrix * vec4(transformed, 1.0)).xyz;');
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
        object.receiveShadow = true; object.castShadow = !object.material.transparent; object.frustumCulled = true;
      }
    });
  }, [scene]);
  // Cached useGLTF assets remain shared across route mounts; R3F must not dispose them.
  return <>
    <primitive object={scene} dispose={null} />
    {inside && ROOMS.map(room => <pointLight key={room.name} position={[room.x * HOUSE_SCALE, 5.3, room.z * HOUSE_SCALE]} color="#ffe8cd" intensity={24*site.scale**2} distance={16*site.scale} decay={2} />)}
  </>;
}
