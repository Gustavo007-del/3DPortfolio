import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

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
const surfaceKeys = Object.keys(surfaces) as (keyof typeof surfaces)[];

// Both the lawn and the paving sample the Blender shadow bake in garden metres.
// The UVs are independent of each material's repeating detail maps.
function groundShade(material: THREE.MeshStandardMaterial, shade: THREE.Texture) {
  material.onBeforeCompile = shader => {
    shader.uniforms.courtyardShade = { value: shade };
    shader.vertexShader = "varying vec2 vGroundShade;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       vec4 gardenPosition = modelMatrix * vec4(transformed, 1.);
       vGroundShade = vec2((gardenPosition.x - 5. + 16.) / 32., (-gardenPosition.z - 37.7) / 24.);`
    );
    shader.fragmentShader = "uniform sampler2D courtyardShade; varying vec2 vGroundShade;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float gardenSunMask = texture2D(courtyardShade, clamp(vGroundShade, 0., 1.)).r;
        diffuseColor.rgb *= mix(vec3(.22,.28,.33), vec3(1.), gardenSunMask * gardenSunMask);`);
  };
}

function ReflectingPool({sky, reduced, evening}: {sky: THREE.Texture; reduced: boolean; evening: boolean}) {
  const uniforms = useMemo(() => ({ panorama: {value:sky}, time: {value:0}, daylight: {value:1} }), [sky]);
  useFrame(({camera}, dt) => {
    if (!reduced && camera.position.z < -32) uniforms.time.value += Math.min(dt,.08);
    uniforms.daylight.value = evening ? .39 : 1;
  });
  return <mesh position={[2.85,.271,-9.25]} rotation-x={-Math.PI/2}>
    <planeGeometry args={[1.66,4.48]}/>
    <shaderMaterial uniforms={uniforms} vertexShader={`
      varying vec3 vWorld; varying vec2 vBasin;
      void main() {
        vBasin = position.xy;
        vWorld = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
      }`} fragmentShader={`
      uniform sampler2D panorama; uniform float time, daylight;
      varying vec3 vWorld; varying vec2 vBasin;
      void main() {
        vec2 delta = vBasin - vec2(0.,1.94);
        float r = length(delta);
        float ripple = .058 * cos(r*47.-time*5.) * exp(-2.7*r);
        vec2 slope = ripple * delta / max(.015,r) + .009 * vec2(sin(vBasin.y*12.+time),cos(vBasin.x*16.-time*.7));
        vec3 n = normalize(vec3(slope.x,1.,-slope.y));
        vec3 eye = normalize(cameraPosition-vWorld);
        vec3 ray = reflect(-eye,n);
        vec2 uv = vec2(atan(ray.x,-ray.z)*.15915494+.48,asin(clamp(ray.y,-1.,1.))*.31830989+.5);
        vec3 reflection = texture2D(panorama,uv).rgb;
        float fresnel = .075+.925*pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 water = mix(vec3(.024,.082,.068), reflection, .23+.73*fresnel);
        gl_FragColor=vec4(daylight*(water+max(ripple,0.)*.48),1.);
        #include <colorspace_fragment>
      }`}/>
  </mesh>;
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
