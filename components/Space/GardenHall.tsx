import { Suspense, useEffect } from "react";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";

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

export default function GardenHall() {
  return <group position={[18.2,0,4.7]}>
    <Suspense fallback={null}><Interior/></Suspense>
  </group>;
}
