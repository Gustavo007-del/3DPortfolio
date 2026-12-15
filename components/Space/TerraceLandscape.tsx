import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

import ReflectingPool from "./ReflectingPool";

const folder = "/models/terrace/";
const hall = "/textures/hall/";
const wood = "/textures/house/wood_table_001/";
const surfaces = {
  stone: hall + "concrete_floor-Diffuse.webp",
  stoneNormal: hall + "concrete_floor-nor_gl.webp",
  stoneRough: hall + "concrete_floor-arm.webp",
  wood: wood + "diff.jpg",
  woodNormal: wood + "nor_gl.jpg",
  woodRough: wood + "rough.jpg",
  grass: hall + "grass_ground-Diffuse.webp",
  grassNormal: hall + "grass_ground-nor_gl.webp",
  // Garden Nook by Dimitrios Savva and Jarod Guest (CC0), polyhaven.com/a/garden_nook.
  sky: folder + "garden-nook.webp",
  mulch: folder + "mulch.webp",
  leaf: folder + "leaf-veins.webp",
  shade: folder + "courtyard-shade.png",
};

const compactSurfaces = {...surfaces, sky: folder + "garden-nook-mobile.webp"};
export function preloadTerrace(compact: boolean) {
  useLoader.preload(THREE.TextureLoader, Object.values(compact ? compactSurfaces : surfaces));
  useGLTF.preload(folder + (compact ? "courtyard-mobile.glb" : "courtyard.glb"), folder + "draco/");
}

const surfaceKeys = Object.keys(surfaces) as (keyof typeof surfaces)[];

// Both the lawn and the paving sample the Blender shadow bake in garden metres.
// The UVs are independent of each material's repeating detail maps.
export function groundShade(material: THREE.MeshStandardMaterial, shade: THREE.Texture, transform = new THREE.Vector4(5,-37.7,1,-1)) {
  material.onBeforeCompile = shader => {
    shader.uniforms.courtyardShade = { value: shade };
    shader.uniforms.gardenTransform = { value: transform };
    shader.vertexShader = "uniform vec4 gardenTransform; varying vec2 vGroundShade;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       vec4 gardenPosition = modelMatrix * vec4(transformed, 1.);
       vGroundShade = ((gardenPosition.xz - gardenTransform.xy) * gardenTransform.zw + vec2(16.,0.)) / vec2(32.,24.);`
    );
    shader.fragmentShader = "uniform sampler2D courtyardShade; varying vec2 vGroundShade;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float gardenSunMask = texture2D(courtyardShade, clamp(vGroundShade, 0., 1.)).r;
        diffuseColor.rgb *= mix(vec3(.22,.28,.33), vec3(1.), gardenSunMask * gardenSunMask);`);
  };
}

export default function TerraceLandscape({compact, evening, reduced}: {compact:boolean; evening:boolean; reduced:boolean}) {
  const file = compact ? "courtyard-mobile.glb" : "courtyard.glb";
  const {scene} = useGLTF(folder + file, folder + "draco/");
  const source = useLoader(THREE.TextureLoader, Object.values(compact ? compactSurfaces : surfaces));
  const textures = useMemo(() => {
    const result = {} as Record<keyof typeof surfaces,THREE.Texture>;
    for (const [i,key] of surfaceKeys.entries()) {
      const map = source[i].clone();
      const isGround = key.startsWith("grass");
      const backdrop = key === "sky" || key === "shade";
      map.colorSpace = ["wood","stone","grass","sky","leaf","mulch"].includes(key) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      map.flipY = backdrop || isGround;
      if (!backdrop && key !== "leaf") {
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.setScalar(isGround ? 20 : key.startsWith("wood") ? .85 : .68);
      } else if (key === "sky") {
        map.wrapS = THREE.RepeatWrapping;
        map.repeat.x = -.5;
        map.offset.x = .73;
      }
      map.anisotropy = compact ? 2 : 4;
      map.needsUpdate = true;
      result[key] = map;
    }
    return result;
  },[source,compact]);

  const garden = useMemo(() => {
    const model = scene.clone(true);
    const finishes: THREE.MeshStandardMaterial[] = [];
    model.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = (object.material as THREE.MeshStandardMaterial).clone();
      finishes.push(material);
      object.material = material;
      switch (material.name) {
        case "Bark":
          material.map = textures.stone;
          material.normalMap = textures.stoneNormal;
          material.normalScale.setScalar(1);
          material.roughness = .98;
          break;
        case "Leaves":
        case "Crown":
          material.map = textures.leaf;
          material.color.set("#c3d4ac");
          material.roughness = .91;
          break;
        case "Mulch":
          material.map = textures.mulch;
          material.normalMap = textures.stoneNormal;
          material.normalScale.setScalar(.34);
          groundShade(material,textures.shade);
          material.roughness = 1;
          break;
        case "Timber":
          material.map = textures.wood;
          material.normalMap = textures.woodNormal;
          material.normalScale.setScalar(.48);
          material.roughnessMap = textures.woodRough;
          break;
        case "Limestone":
        case "Basalt":
        case "Terracotta":
        case "Brick":
          material.map = textures.stone;
          material.normalMap = textures.stoneNormal;
          material.normalScale.setScalar(.42);
          material.roughnessMap = textures.stoneRough;
          if (material.name === "Limestone") groundShade(material,textures.shade);
          break;
        case "Bronze":
          material.metalness = .69;
          material.roughness = .38;
          break;
        case "Opal":
          material.emissive.set("#ffbb72");
          break;
      }
    });
    const lawn = new THREE.MeshStandardMaterial({map:textures.grass, normalMap:textures.grassNormal, roughness:.94, color:"#abb58a"});
    lawn.normalScale.setScalar(.38);
    groundShade(lawn,textures.shade);
    finishes.push(lawn);
    return {model, finishes, lawn};
  },[scene,textures]);
  useEffect(() => {
    for (const finish of garden.finishes) if (finish.name === "Opal") finish.emissiveIntensity = evening ? 1.8 : .18;
  },[evening,garden]);
  useEffect(() => () => garden.finishes.forEach(m => m.dispose()),[garden]);
  useEffect(() => () => Object.values(textures).forEach(t => t.dispose()),[textures]);

  return <>
    <primitive object={garden.model}/>
    <mesh position={[0,-.158,-12.01]} rotation-x={-Math.PI/2} material={garden.lawn}>
      <planeGeometry args={[43,24]}/>
    </mesh>
    <ReflectingPool sky={textures.sky} reduced={reduced} evening={evening}/>
    <mesh position={[2.85,.563,-11.19]}>
      <cylinderGeometry args={[.018,.012,.61,8]}/>
      <meshPhysicalMaterial color="#abc2b6" metalness={.35} roughness={.12} transparent opacity={.66}/>
    </mesh>
    <mesh position={[0,1.8,-.1]} rotation-y={Math.PI}>
      <sphereGeometry args={[27,48,28,0,Math.PI]}/>
      <meshBasicMaterial map={textures.sky} side={THREE.BackSide} color={evening ? "#9994a9" : "#ffffff"} toneMapped={false}/>
    </mesh>
  </>;
}
