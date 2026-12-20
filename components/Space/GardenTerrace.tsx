import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { toHouse } from "./alpenglow/world";
import { ActionLabel } from "./HouseObjects";

export const terraceDoor = { x: 5, z: -37.7, width: 2.1, height: 3.45 };

function Beam({at, size, color}: {at:[number,number,number]; size:[number,number,number]; color:string}) {
  return <mesh position={at} receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.76}/></mesh>;
}

export default function GardenTerrace({enabled,reduced}:{enabled:boolean; reduced:boolean}) {
  const oak = useTexture("/textures/house/wood_table_001/diff.jpg");
  useEffect(() => { oak.colorSpace = THREE.SRGBColorSpace; }, [oak]);

  const local = useRef(new THREE.Vector3());
  const hinge=useRef<THREE.Group>(null);
  const [manual,setManual]=useState(false);
  const [inside,setInside]=useState(false);
  const lastInside=useRef(false);

  useFrame(({camera},dt)=>{

    const p=local.current.copy(camera.position).applyMatrix4(toHouse);
    if(!hinge.current)return;
    const dx=p.x-terraceDoor.x,dz=p.z-terraceDoor.z;
    if ((dz>0)!==lastInside.current) { lastInside.current=dz>0; setInside(dz>0); }
    const passing=Math.abs(dx)<1.5 && Math.abs(dz)<3;

    const angle=(manual || passing)?Math.PI*.51:0;
    hinge.current.rotation.y=reduced?angle:THREE.MathUtils.damp(hinge.current.rotation.y,angle,10,dt);
  });
  const toggle=()=>setManual(open=>!open);
  return <group position={[terraceDoor.x,0,terraceDoor.z]}>
    {[-1,1].map(side=><Beam key={side} at={[side*1.11,1.75,0]} size={[.13,3.5,.36]} color="#5f4734"/>)}
    <Beam at={[0,3.5,0]} size={[2.34,.14,.36]} color="#5f4734"/>
    <group ref={hinge} position={[-1.04,0,-.04]} onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();toggle();}}}>
      <mesh position={[1.04,1.72,0]}><boxGeometry args={[2.08,3.44,.095]}/><meshStandardMaterial map={oak} color="#af8d67"/></mesh>
      {[-1,1].map(side=><Beam key={side} at={[1.83,1.33,side*.085]} size={[.23,.045,.1]} color="#c49a57"/>)}
    </group>
    <ActionLabel enabled={enabled && inside} position={[1.5,1.65,.35]}><button aria-pressed={manual} onClick={toggle}>{manual?"Release door":"Hold door open"}</button></ActionLabel>
  </group>;
}
