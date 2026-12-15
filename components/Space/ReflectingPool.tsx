import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Height and its two horizontal derivatives share the same wave phases.
// This keeps the moving surface and its reflected garden in step.
const waves = `
  uniform float ambientTime, rippleTime;
  uniform vec3 impulses[4];

  vec3 swell(vec2 p, vec2 frequency, float speed, float amplitude) {
    float phase = dot(p, frequency) - speed * ambientTime;
    return amplitude * vec3(sin(phase), frequency * cos(phase));
  }

  vec3 waveField(vec2 p) {
    vec3 wave = swell(p, vec2(2.6, 4.3), 1.35, .0045)
              + swell(p, vec2(-6.4, 2.8), 1.9, .0028);
    vec2 source = p - vec2(0., 1.94);
    float r = length(source);
    float phase = 26.*r - 4.8*ambientTime;
    float inlet = .0045 * exp(-1.35*r);
    wave += inlet * vec3(sin(phase), source/max(r,.025) * (26.*cos(phase)-1.35*sin(phase)));
    for (int i=0; i<4; i++) {
      float age = rippleTime - impulses[i].z;
      if (age < 0. || age > 3.2) continue;
      vec2 delta = p - impulses[i].xy;
      float radius = length(delta);
      float front = radius - .92*age;
      float envelope = .013 * smoothstep(0.,.09,age) * exp(-10.*front*front - 1.35*age);
      float ring = 22.*front;
      wave += envelope * vec3(sin(ring), delta/max(radius,.025) * (22.*cos(ring)-20.*front*sin(ring)));
    }
    return wave;
  }
`;

export default function ReflectingPool({sky, reduced, evening}: {sky: THREE.Texture; reduced: boolean; evening: boolean}) {
  const nextRipple = useRef(0);
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    panorama: {value:sky}, ambientTime:{value:0}, rippleTime:{value:0}, daylight:{value:1},
    impulses: {value:Array.from({length:4},()=>new THREE.Vector3(0,0,-10))},
  }),[sky]);

  useFrame(({camera}, dt) => {
    const live = material.current?.uniforms;
    if (!live) return;
    if (camera.position.z < -32) {
      const step = Math.min(dt,.08);
      if (!reduced) live.ambientTime.value += step;
      live.rippleTime.value += step;
    }
    live.daylight.value = evening ? .39 : 1;
  });

  return <mesh name="Courtyard water" position={[2.85,.30,-9.25]} rotation-x={-Math.PI/2}
    onClick={event => {
      const live = material.current?.uniforms;
      if (!live || !event.uv || event.delta > 5 || event.camera.position.z > -37) return;
      const {x,y} = event.uv;
      live.impulses.value[nextRipple.current].set((x-.5)*1.66,(y-.5)*4.48,live.rippleTime.value);
      nextRipple.current = (nextRipple.current+1)%live.impulses.value.length;
      event.stopPropagation();
    }}>
    <planeGeometry args={[1.66,4.48,20,48]}/>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={`
      ${waves}
      varying vec3 vWorld;
      varying vec2 vBasin;
      void main() {
        vBasin = position.xy;
        vec3 surface = position;
        surface.z += clamp(waveField(vBasin).x,-.029,.032);
        vWorld = (modelMatrix * vec4(surface,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
      }`} fragmentShader={`
      ${waves}
      uniform sampler2D panorama;
      uniform float daylight;
      varying vec3 vWorld;
      varying vec2 vBasin;
      void main() {
        vec3 wave = waveField(vBasin);
        vec3 normal = normalize(vec3(-wave.y,1.,wave.z));
        vec3 eye = normalize(cameraPosition-vWorld);
        vec3 ray = reflect(-eye,normal);
        vec2 uv = vec2(atan(ray.x,-ray.z)*.15915494+.48,asin(clamp(ray.y,-1.,1.))*.31830989+.5);
        vec3 reflection = texture2D(panorama,uv).rgb;
        float fresnel = .075+.925*pow(1.-clamp(dot(normal,eye),0.,1.),4.);
        vec3 water = mix(vec3(.024,.082,.068),reflection,.24+.72*fresnel);
        vec3 halfVector = normalize(eye+normalize(vec3(-.6,.8,-.4)));
        water += vec3(.85,.77,.55)*pow(max(dot(normal,halfVector),0.),85.)*.32;
        gl_FragColor=vec4(daylight*water,1.);
        #include <colorspace_fragment>
      }`}/>
  </mesh>;
}
