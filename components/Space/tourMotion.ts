import * as THREE from "three";

type Pose = {position: THREE.Vector3; target: THREE.Vector3};
const TABLE_SIZE = 96;
const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b-a), Math.cos(b-a));

// Bake a distance-sampled camera rail once per viewport. The camera turns into
// the direction of travel on crossings and settles on the exhibit at arrival.
export function makeTourRail(path: THREE.CurvePath<THREE.Vector3>, from: Pose, to: Pose, turnAtDoor: boolean) {
  const length = path.getLength();
  const points = Array.from({length: TABLE_SIZE+1}, (_,i) => path.getPoint(i/TABLE_SIZE));
  const headings: number[] = [];
  const departure = from.target.clone().sub(from.position).normalize();
  const arrival = to.target.clone().sub(to.position).normalize();
  const first = Math.atan2(departure.x,departure.z);
  const last = Math.atan2(arrival.x,arrival.z);
  const travel = new THREE.Vector3();
  const reach = Math.max(2,Math.min(22,Math.round(2.5*TABLE_SIZE/Math.max(1,length))));
  for (let i=0; i<=TABLE_SIZE; i++) {
    // Look several metres ahead to anticipate corners. A centred window also
    // supplies a stable tangent just before the end of a segment.
    travel.subVectors(points[Math.min(TABLE_SIZE,i+reach)],points[Math.max(0,i-2)]);
    const tangent = Math.atan2(travel.x,travel.z);
    headings.push(i===0 ? first+angleDelta(first,tangent) : headings[i-1]+angleDelta(headings[i-1],tangent));
  }
  const endHeading = headings[TABLE_SIZE]+angleDelta(headings[TABLE_SIZE],last);
  const beginHeading = headings[0]+angleDelta(headings[0],first);
  for (let i=0; i<=TABLE_SIZE; i++) {
    const t = i/TABLE_SIZE;
    const aimed = THREE.MathUtils.lerp(beginHeading,headings[i],THREE.MathUtils.smoothstep(t,0,turnAtDoor ? .24 : .33));
    const guided = THREE.MathUtils.lerp(aimed,endHeading,THREE.MathUtils.smoothstep(t,.59,1));
    const direct = beginHeading + angleDelta(first,last)*THREE.MathUtils.smootherstep(t,0,1);
    // Nearby portraits are a single pan. Only long crossings follow the corridor.
    headings[i] = length<8 && !turnAtDoor ? direct : guided;
  }
  return {
    sample(fraction: number, position: THREE.Vector3, direction: THREE.Vector3) {
      const t = THREE.MathUtils.smoothstep(fraction,0,1);
      const k = t*TABLE_SIZE, i = Math.min(Math.floor(k),TABLE_SIZE-1);
      const travelIndex = turnAtDoor ? THREE.MathUtils.smoothstep(t,.16,1)*TABLE_SIZE : k;
      const j = Math.min(Math.floor(travelIndex),TABLE_SIZE-1);
      position.lerpVectors(points[j],points[j+1],travelIndex-j);
      const yaw = THREE.MathUtils.lerp(headings[i],headings[i+1],k-i);
      const pitch = THREE.MathUtils.lerp(Math.asin(departure.y),Math.asin(arrival.y),t);
      direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    }
  };
}
