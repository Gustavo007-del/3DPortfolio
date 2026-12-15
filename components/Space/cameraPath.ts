import * as THREE from "three";
import { ROOMS, HOUSE_SCALE } from "./houseLayout";

// Keep doorway crossings straight; round only the turns inside room centres.
export function houseCameraPath(start: THREE.Vector3, end: THREE.Vector3) {
  const centres = ROOMS.map(room => new THREE.Vector3(room.x * HOUSE_SCALE, 2.65, room.z * HOUSE_SCALE));
  const nearest = (p: THREE.Vector3) => centres.reduce((best, c, i) => c.distanceToSquared(p) < centres[best].distanceToSquared(p) ? i : best, 0);
  const outside = (p: THREE.Vector3) => p.z < -37.45;
  const glassHall = (p: THREE.Vector3) => p.x > 10 && p.z > -2 && p.z < 12;
  const from = glassHall(start) ? 2 : nearest(start), to = glassHall(end) ? 2 : nearest(end);
  const points = [start.clone()];
  const portal = (p: THREE.Vector3, entering: boolean) => {
    let crossing: THREE.Vector3[] = [];
    if (outside(p)) crossing = [new THREE.Vector3(5,1.9,-40), new THREE.Vector3(5,2.25,-36)];
    if (glassHall(p)) crossing = [new THREE.Vector3(18.2,2.65,0), new THREE.Vector3(18.2,2.65,-4)];
    return entering ? crossing : crossing.reverse();
  };
  points.push(...portal(start,true));
  if (from !== to) {
    const step = from < to ? 1 : -1;
    for (let i = from; ; i += step) { points.push(centres[i].clone()); if (i === to) break; }
  }
  points.push(...portal(end,false));
  points.push(end.clone());

  const clean = points.filter((point, i) => i === 0 || point.distanceTo(points[i - 1]) > 0.001);
  const path = new THREE.CurvePath<THREE.Vector3>();
  let previous = clean[0];
  for (let i = 1; i < clean.length - 1; i++) {
    const corner = clean[i];
    const radius = Math.min(1.1, corner.distanceTo(clean[i - 1]) * 0.25, corner.distanceTo(clean[i + 1]) * 0.25);
    const enter = corner.clone().addScaledVector(clean[i - 1].clone().sub(corner).normalize(), radius);
    const leave = corner.clone().addScaledVector(clean[i + 1].clone().sub(corner).normalize(), radius);
    path.add(new THREE.LineCurve3(previous, enter));
    path.add(new THREE.QuadraticBezierCurve3(enter, corner, leave));
    previous = leave;
  }
  path.add(new THREE.LineCurve3(previous, clean[clean.length - 1]));
  return path;
}

export const cameraEase = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
