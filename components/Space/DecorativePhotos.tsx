"use client";

import { useTexture } from "@react-three/drei";
import { SRGBColorSpace } from "three";
import { useEffect } from "react";

type Print = { image: string; position: [number, number, number]; rotation: number; width: number; height: number };
const prints: Print[] = [
  { image: "godfather", position: [8.88, 2.4, 11.43], rotation: -Math.PI/2, width: 1.72, height: 2.22 },
  { image: "keyboard-cat", position: [-8.88, 2.65, -5.35], rotation: Math.PI/2, width: 1.85, height: 1.55 },
  { image: "moonwalk", position: [27.08, 2.4, -24], rotation: -Math.PI/2, width: 1.9, height: 1.95 },
  { image: "cameraman", position: [-8.88, 2.4, -23], rotation: Math.PI/2, width: 1.8, height: 1.88 },
  { image: "moonrise", position: [-8.88, 2.65, 13.7], rotation: Math.PI/2, width: 1.55, height: 1.58 },
  { image: "rocket", position: [-8.88, 3.03, 12.05], rotation: Math.PI/2, width: 1.16, height: .82 },
  { image: "astronaut", position: [-8.88, 1.95, 12.05], rotation: Math.PI/2, width: 1.02, height: 1.04 },
];

function Photo({print}: {print: Print}) {
  const texture = useTexture(`/gallery-photos/${print.image}.webp`);
  useEffect(() => { texture.colorSpace = SRGBColorSpace; texture.needsUpdate = true; }, [texture]);
  const ratio = texture.image.width / texture.image.height;
  const width = Math.min(print.width - .26, (print.height - .26) * ratio);
  return <group position={print.position} rotation={[0,print.rotation,0]}>
    <mesh><boxGeometry args={[print.width,print.height,.08]}/><meshStandardMaterial color="#503e32" roughness={.46}/></mesh>
    <mesh position-z={.042}><planeGeometry args={[print.width-.085,print.height-.085]}/><meshStandardMaterial color="#ede5d6" /></mesh>
    <mesh position-z={.045}><planeGeometry args={[width,width/ratio]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>
  </group>;
}

export default function DecorativePhotos() {
  return <>{prints.map(print => <Photo key={print.image} print={print}/>)}</>;
}
