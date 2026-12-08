"use client";

import { useTexture } from "@react-three/drei";
import { SRGBColorSpace } from "three";
import { useEffect } from "react";

// Replace these URLs with your own JPG, PNG, or WebP images.
export const decorativePhotos = [
  { src: "/gallery-photos/coast.svg", position: [8.88, 2.4, 12.3], rotation: -Math.PI / 2 },
  { src: "/gallery-photos/dunes.svg", position: [-8.88, 2.4, -5.5], rotation: Math.PI / 2 },
  { src: "/gallery-photos/mountains.svg", position: [27.08, 2.4, -24], rotation: -Math.PI / 2 },
  { src: "/gallery-photos/garden.svg", position: [-8.88, 2.4, -23], rotation: Math.PI / 2 },
];

function Photo({ photo }: { photo: typeof decorativePhotos[number] }) {
  const texture = useTexture(photo.src);
  useEffect(() => { texture.colorSpace = SRGBColorSpace; texture.needsUpdate = true; }, [texture]);
  return <group position={photo.position as [number, number, number]} rotation={[0, photo.rotation, 0]}>
    <mesh position={[0, 0, 0.025]}><planeGeometry args={[1.72, 2.22]} /><meshStandardMaterial color="#eee8dc" roughness={0.95} /></mesh>
    <mesh position={[0, 0, 0.03]}><planeGeometry args={[1.36, 1.82]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>
  </group>;
}

export default function DecorativePhotos() {
  return <>{decorativePhotos.map(photo => <Photo key={photo.src} photo={photo} />)}</>;
}
