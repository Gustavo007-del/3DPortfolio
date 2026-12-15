import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox, useTexture } from "@react-three/drei";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { LevaPanel, useControls, useCreateStore } from "leva";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { groundShade } from "./TerraceLandscape";

const MAPS = ["Diffuse", "nor_gl", "arm"];
function useSurface(name: string, repeat: number) {
  const maps = useTexture(MAPS.map(key => `/textures/hall/${name}-${key}.webp`));
  useEffect(() => {
    maps.forEach((map, index) => {
      map.colorSpace = index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.setScalar(repeat); map.anisotropy = 4; map.needsUpdate = true;
    });
  }, [maps,repeat]);
  return {map:maps[0], normalMap:maps[1], roughnessMap:maps[2], aoMap:maps[2]};
}

function Interior() {
  const concrete=useSurface("concrete_floor",5);
  return <>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[14,12]}/>
      <meshStandardMaterial {...concrete} roughness={.52} metalness={.12}/>
    </mesh>
    <RoundedBox position={[-5,.47,2]} args={[2.6,.18,.68]} radius={.07} smoothness={2} castShadow><meshStandardMaterial color="#836948" roughness={.46}/></RoundedBox>
    {[-5.9,-4.1].map(x=><mesh key={x} position={[x,.21,2]} castShadow><boxGeometry args={[.19,.42,.5]}/><meshStandardMaterial color="#514c40" roughness={.67}/></mesh>)}
    <mesh position={[0,5.64,0]}><boxGeometry args={[13.98,.09,11.98]}/><meshStandardMaterial color="#817969" roughness={.86}/></mesh>
    <mesh position={[0,5.78,0]}><boxGeometry args={[14.4,.22,12.4]}/><meshStandardMaterial color="#d8d1c2" roughnessMap={concrete.roughnessMap}/></mesh>
    {[0,-1,1].map(side=>{
      const width=side===0?14:12;
      return <group key={side} position={[side*7,0,side===0?6:0]} rotation={[0,side*Math.PI/2,0]}>
        <mesh position={[0,2.83,0]}><boxGeometry args={[width,5.66,.025]}/>
          <meshStandardMaterial transparent opacity={.12} depthWrite={false} roughness={.12} metalness={.28} color="#ebf5f0"/>
        </mesh>
        {[-.5,0,.5].map(k=><RoundedBox key={k} position={[k*width,2.83,0]} args={[.095,5.66,.14]} radius={.012} smoothness={1} castShadow><meshStandardMaterial color="#49483e" metalness={.72} roughness={.35}/></RoundedBox>)}
        {[-1,1].map(k=><mesh key={k} position={[k*width/2,2.83,0]} castShadow><boxGeometry args={[.14,5.66,.14]}/><meshStandardMaterial color="#514b40" metalness={.7} roughness={.36}/></mesh>)}
        {[.055,5.59].map(y=><mesh key={y} position={[0,y,0]}><boxGeometry args={[width,.11,.17]}/><meshStandardMaterial color="#4f4e46" metalness={.7} roughness={.36}/></mesh>)}
      </group>;
    })}
  </>;
}

function Grounds({quality}: {quality:boolean}) {
  const {scene} = useGLTF("/models/terrace/hall.glb", "/models/terrace/draco/");
  const [grass,normal,stone,mulch,leaf,shade] = useTexture([
    "/textures/hall/grass_ground-Diffuse.webp", "/textures/hall/grass_ground-nor_gl.webp",
    "/textures/hall/concrete_floor-Diffuse.webp", "/models/terrace/mulch.webp",
    "/models/terrace/leaf-veins.webp", "/models/terrace/hall-shade.png"
  ]);
  const garden = useMemo(()=>{
    const maps = [grass,normal,stone,mulch,leaf].map((source,i)=>{
      const t=source.clone();
      t.colorSpace=i===1?THREE.NoColorSpace:THREE.SRGBColorSpace;
      t.flipY=i<2;
      if(i!==4) {
        t.wrapS=t.wrapT=THREE.RepeatWrapping;
        if(i<2) t.repeat.set(13,8);
        else t.repeat.setScalar(.68);
      }
      t.anisotropy=quality?4:2;
      t.needsUpdate=true;
      return t;
    });
    const model=scene.clone();
    const lawn=new THREE.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughness:1,color:"#879e65"});
    lawn.normalScale.setScalar(.42);
    // Blender path starts 6.81 m from its origin, just beyond the sill.
    const transform=new THREE.Vector4(21.2,4.25,-1,1);
    groundShade(lawn,shade,transform);
    const materials=[lawn];
    model.traverse(o=>{
      if(!(o instanceof THREE.Mesh)) return;
      const m=o.material.clone() as THREE.MeshStandardMaterial;
      materials.push(m);
      o.material=m;
      if(m.name==="Mulch"||m.name==="Limestone"){
        m.map=maps[m.name==="Mulch"?3:2];
        groundShade(m,shade,transform);
      } else if(m.name==="Leaves"||m.name==="Crown"){
        m.map=maps[4];
        m.color.set("#aabe85");
      } else if(m.name==="Bark") m.map=maps[2];
    });
    return {model,lawn,materials,maps};
  },[grass,normal,stone,mulch,leaf,shade,quality]);
  useEffect(()=>()=>{garden.materials.forEach(m=>m.dispose());garden.maps.forEach(t=>t.dispose())},[garden]);
  return <>
    <primitive object={garden.model} position={[3,0,-.45]} rotation-y={Math.PI}/>
    <mesh position={[3,-.158,15]} rotation-x={-Math.PI/2} material={garden.lawn}>
      <planeGeometry args={[29,18]}/>
    </mesh>
    <mesh position={[11,-.158,0]} rotation-x={-Math.PI/2} material={garden.lawn}>
      <planeGeometry args={[8,12]}/>
    </mesh>
  </>;
}
function GardenBackdrop({ visible }: { visible: boolean }) {
  const map = useTexture("/textures/hall/garden-panorama.webp");
  const sky = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    const backdrop = new GroundedSkybox(map, 2.4, 34, 32);
    // Paint the panorama behind opaque architecture, including the flattened
    // photographic ground that extends underneath the house.
    backdrop.renderOrder = -100;
    backdrop.material.depthWrite = false;
    return backdrop;
  }, [map]);
  useEffect(() => () => { sky.geometry.dispose(); sky.material.dispose(); }, [sky]);
  return <primitive object={sky} position-y={1.9} visible={visible} />;
}

function GardenExterior({ quality, visible }: { quality: boolean; visible: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    if (!group.current) return;
    const root=group.current;
    root.traverse(node=>{
      if (!(node instanceof THREE.Mesh)) return;
      for(const mat of [node.material].flat()) for(const value of Object.values(mat))
        if(value instanceof THREE.Texture) gl.initTexture(value);
    });
    void gl.compileAsync(root, camera, scene);
  }, [gl, camera, scene, quality]);
  return <group ref={group} visible={visible}>
    <GardenBackdrop visible={visible}/>
    <Grounds quality={quality}/>
    
  </group>;
}

function DebugLighting() {
  const { gl, scene } = useThree();
  const store = useCreateStore();
  const {sun, fog, exposure} = useControls("Garden hall", {
    sun:{value:2.1,min:.2,max:4}, fog:{value:.012,min:0,max:.04}, exposure:{value:.95,min:.5,max:1.6}
  }, {store});
  useEffect(() => {
    const previousFog = scene.fog;
    const previousExposure = gl.toneMappingExposure;
    const light = scene.getObjectByName("Gallery sunlight") as THREE.DirectionalLight | undefined;
    const previousSun = light?.intensity;
    scene.fog = new THREE.FogExp2("#cdd3bb", fog);
    gl.toneMappingExposure = exposure;
    if (light) light.intensity = sun;
    return () => {
      scene.fog = previousFog;
      gl.toneMappingExposure = previousExposure;
      if (light && previousSun !== undefined) light.intensity = previousSun;
    };
  }, [gl, scene, sun, fog, exposure]);
  return <Html fullscreen style={{pointerEvents:"none"}}><div style={{position:"fixed",top:70,right:12,width:260,pointerEvents:"auto"}}><LevaPanel store={store} fill/></div></Html>;
}

export default function GardenHall({quality}:{quality:boolean}) {
  const [near,setNear]=useState(false);
  const debug = useMemo(() => new URLSearchParams(window.location.search).has("hallDebug"), []);
  const state=useRef(false);
  useFrame(({camera})=>{
    const p=camera.position;
    const next=p.x>10.2&&p.x<26&&p.z>(state.current?-6:-5)&&p.z<12;
    if(next!==state.current){state.current=next;setNear(next)}
  });
  return <group position={[18.2,0,4.7]}>
    <Suspense fallback={null}><Interior/></Suspense>
    <Suspense fallback={null}><GardenExterior quality={quality} visible={near}/></Suspense>
    {debug && near && <DebugLighting/>}

  </group>;
}
