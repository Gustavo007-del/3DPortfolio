import * as THREE from 'three'
import {random} from './world.js'
import {portal,pathX,pathY} from './site.js'

const {radius,spring,crown}=portal
const height=spring+crown

// Bake the engraving once. The shader lights the gilding independently of
// the view into the house, so the ornament can dissolve as the rabbit arrives.
function engraving(){
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=2048
  const c=canvas.getContext('2d')
  c.scale(canvas.width/320,canvas.height/888)
  c.translate(160,0)
  c.lineCap='round'
  c.lineJoin='round'
  c.fillStyle=c.strokeStyle='white'
  const line=(path,width=2)=>{
    c.lineWidth=width
    c.stroke(new Path2D(path))
  }
  function ring(x,y,r,w){
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.lineWidth=w
    c.stroke()
  }
  function rose(y,r,n){
    c.save()
    c.translate(0,y)
    c.scale(r/100,r/100)
    for(const [size,w] of [[102,2],[96,4],[81,1.6],[43,2],[36,3],[20,1.7]]) ring(0,0,size,w)
    for(let i=0;i<n;i++){
      c.rotate(Math.PI*2/n)
      line('M0 33 Q-24 54 0 86 Q24 54 0 33 M0 55 L0 71',2.3)
      line('M0 22 Q-9 13 0 0 Q9 13 0 22',1.2)
      ring(0,91,1.6,2)
    }
    c.restore()
  }
  function scroll(x,y,r,angle){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(r/40,r/40)
    line('M0 82 C-2 41 -40 44 -40 0 A40 40 0 0 1 40 0 A33 33 0 0 1 -26 0 A22 22 0 0 1 18 0 A12 12 0 0 1 -6 0 Q-6 -7 0 -6',3.6)
    line('M-32 2 Q-32 33 -5 45 Q-23 30 -32 2 M-26 -22 Q-8 -40 19 -25 Q-7 -30 -26 -22',1.9)
    c.restore()
  }
  for(const sign of [1,-1]){
    c.save()
    c.scale(sign,1)
    for(const d of [5,13,22]){
      line(`M0 ${d} C93 ${40+d} ${160-d} 105 ${160-d} 231 L${160-d} 690 Q${160-d} 827 0 ${887-d}`,d===13?4:1.8)
    }
    line('M0 48 Q103 90 118 192 Q80 139 0 142 M0 150 Q111 150 131 252 Q68 214 0 223',2.8)
    line('M0 393 C38 322 136 350 133 230 C117 320 30 276 0 330',4)
    line('M0 317 C17 286 112 313 120 215 M0 198 C85 174 100 257 131 273',1.6)
    scroll(46,120,21,-.48)
    scroll(66,198,30,-.84)
    scroll(35,259,27,-.34)
    scroll(105,363,28,.27)
    scroll(64,386,18,.84)
    for(let i=0;i<12;i++){
      c.save()
      c.translate(129,395+i*24)
      c.rotate(.62)
      line('M0 0 Q-16 11 0 23 Q16 11 0 0',1.65)
      c.restore()
    }
    for(const [r,w] of [[37,4],[44,1.5],[62,2.4],[83,3.4],[92,1.4]]){
      line(`M0 ${458-r*1.23} Q${r} ${454-r*.68} ${r} 467 L${r} ${634-r*.4} Q${r} 668 0 ${696+r*.35}`,w)
    }
    for(let i=0;i<4;i++)scroll(105,443+55*i,22,.1)
    for(let i=0;i<6;i++)scroll(52,468+i*27,9,.22)
    line('M0 431 C27 433 28 460 18 476 L31 601 L0 635',4)
    line('M0 478 L9 587 L0 613 M0 648 L32 630 L0 676',1.5)
    scroll(73,658,32,.57)
    scroll(96,706,22,.47)
    c.restore()
  }
  rose(88,29,8)
  rose(188,41,9)
  rose(747,79,15)
  rose(840,14,6)
  ring(0,455,12,2)
  const map=new THREE.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

const plane=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const field=`
  varying vec2 st;
  uniform float clock,travel,width,spring,crown,reveal;
  uniform sampler2D seeds;
  float noise(vec2 p){return texture2D(seeds,p/256.).r;}
  float edge(vec2 p){
    return width-length(vec2(p.x,max(0.,p.y-spring)*width/crown));
  }`

const windowShader=field+`
  uniform float shift;
  uniform sampler2D view,etch;
  void main(){
    float h=spring+crown;
    vec2 p=vec2((st.x-.5)*2.*width,st.y*h);
    float border=edge(p);
    if(border<0.)discard;
    float d=min(border,p.y);
    float t=clock*.45;
    vec2 f=p*1.74-vec2(0.,t);
    float cloud=.55*noise(f)+.28*noise(f*2.4+t)+.17*noise(f*7.1);
    float pulse=.92+.08*sin(3.9*p.y+clock*2.+cloud);
    vec2 uv=st+vec2(sin(4.*p.y+t),cos(7.*p.x-t))*.002*cloud;
    float thread=texture2D(etch,uv).a;
    float orb=length(p-vec2(0.,.4876*h));
    vec3 fire=vec3(1.,.29,.025);
    vec3 gold=vec3(1.,.61,.105);
    vec3 hot=vec3(1.,.907,.49);
    vec3 veil=vec3(.029,.012,.027)+fire*(.024+cloud*cloud*.82);
    veil+=gold*(smoothstep(.65,1.,st.y)*.38+exp(-d*4.5)*.48);
    veil+=pulse*thread*mix(gold*1.18,hot*1.95,cloud);
    veil=mix(veil,vec3(.011,.47,.49),exp(-orb*orb*13.)*.98);
    veil+=vec3(.65,1.,.85)*(exp(-orb*orb*88.)*3.+.6*exp(-abs(p.x)*69.-orb*3.));
    // Look through the lower part first, where the rabbit crosses the sill.
    float openGate=smoothstep(.08,.58,reveal*1.12-st.y-.16*(cloud-.5));
    openGate*=1.-smoothstep(3.06,3.56,p.y);
    vec2 look=vec2(p.x, p.y-1.66)/vec2(6.08,3.8)+vec2(.5+shift,.5);
    vec3 room=texture2D(view,clamp(look,.001,.999)).rgb;
    vec3 color=mix(veil,room*vec3(1.15,1.03,.92)+fire*.06,openGate);
    color+=gold*1.45*sin(openGate*3.14159)+pulse*(hot*2.65*exp(-29.*d)+fire*.85*exp(-5.*d));
    color+=travel*vec3(1.,.77,.42)*(.37+1.7*exp(-3.*d));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`

const additive={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}
const halo=field+`
  void main(){
    vec2 p=vec2((st.x-.5)*12.,st.y*12.-1.);
    float d=abs(edge(p));
    float n=noise(p*3.5-vec2(0.,clock*1.75));
    float haze=(exp(-3.45*d)*.69+exp(-1.1*d)*.17)*(.52+n*.44);
    float tail=0.;
    float r=abs(p.x);
    for(int i=0;i<4;i++){
      float a=float(i);
      float y=3.4+a*.91+sin(r*1.64+a*4.+clock*.72)*(.16+r*.15);
      float k=abs(p.y-y);
      tail+=(.65*exp(-k*68.)+.14*exp(-k*9.))*smoothstep(.58,2.,r)*(1.-smoothstep(2.25,5.75,r));
    }
    gl_FragColor=vec4(1.,.49,.12,(haze+tail)*(1.-.63*reveal)*smoothstep(-1.,.4,p.y));
  }`

// One instanced draw for every tongue of fire. The quads turn with the
// camera around their vertical axis, keeping each base fixed to its stone.
function flames(uniforms,rnd){
  const transforms=[]
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const d=.66+rnd()*.53
      transforms.push([side*(1.42+rnd()*1.42),-.13,d,.45+rnd()*.84,.7+rnd()*1.88])
    }
    for(let i=0;i<26;i++){
      const z=portal.z+1.55+i*.45+rnd()*.24
      const h=(.24+rnd()*.48)*(1-i*.023)
      transforms.push([pathX(z)-portal.x+side*(1.08+rnd()*.22),pathY(z)-portal.y-.08,z-portal.z,.3+rnd()*.62,h])
    }
  }
  const mat=new THREE.ShaderMaterial({...additive,uniforms,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 st;
      varying float seed;
      void main(){
        st=uv;
        vec4 origin=instanceMatrix[3];
        seed=origin.z*7.32+origin.x*16.4;
        vec4 v=modelViewMatrix*origin;
        v.x+=position.x*instanceMatrix[0][0];
        v.y+=uv.y*instanceMatrix[1][1];
        gl_Position=projectionMatrix*v;
      }`,fragmentShader:field+`
      varying float seed;
      void main(){
        vec2 uv=vec2(st.x*2.-1.,st.y);
        vec2 f=vec2(uv.x*3.+seed,uv.y*4.-clock*3.45);
        float flame=noise(f)*.58+noise(f*2.19)*.28+noise(f*5.54)*.14;
        float x=uv.x+uv.y*(.27*sin(clock*3.+seed+uv.y*5.)+.76*(flame-.5));
        float heat=1.-length(vec2(x,uv.y*1.18))+(flame-.57)*(.55+uv.y);
        float a=smoothstep(.01,.39,heat)*(1.-smoothstep(.78,1.,uv.y))*(1.-smoothstep(.66,1.,abs(uv.x)));
        vec3 flameColor=mix(vec3(1.,.105,.016),vec3(1.,.79,.25),smoothstep(.24,.97,heat));
        gl_FragColor=vec4(flameColor,a*.71);
      }`})
  mat.forceSinglePass=true
  const batch=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,transforms.length)
  const m=new THREE.Matrix4()
  transforms.forEach(([x,y,z,w,h],i)=>batch.setMatrixAt(i,m.makeScale(w,h,1).setPosition(x,y,z)))
  return batch
}

function embers(uniforms,rnd){
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.BufferAttribute(Float32Array.from({length:320*3},()=>rnd()),3))
  const dust=new THREE.Points(geometry,new THREE.ShaderMaterial({...additive,uniforms,
    vertexShader:`
      uniform float clock,travel;
      varying float light;
      void main(){
        float life=fract(position.y+clock*(.064+position.x*.116));
        float angle=position.z*6.28318;
        float r=1.42+position.x*2.12;
        vec3 p=vec3(cos(angle)*r+sin(life*8.+angle)*.22,life*(4.+position.x*6.),sin(angle)*r+.39);
        p.z+=travel*2.6;
        light=sin(life*3.14159)*(.73+.36*sin(clock*2.8+angle*4.))+travel*.24;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((35.+position.x*71.)/max(.1,-v.z),1.,18.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        float a=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(1.,.68,.19,light*(exp(-4.*a)+.76*exp(-18.*a*a)));
      }`
  }))
  dust.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,5,0),8)
  return dust
}

// A few split pieces of the crown hover just beyond the stonework.
// Each has an irregular, tapered profile with a narrow band of molten gold.
function shards(uniforms,rnd){
  const points=[],colors=[],phase=[]
  const chips=[[-5.18,6.54,-1.3,.54],[-3.74,7.79,.51,.94],[-3.52,3.56,-.8,.48],
    [3.6,6.12,-.44,.55],[4.52,4.28,.84,.96],[5.4,4.59,-.86,.3]]
  for(const [x,y,z,h] of chips){
    const rings=[[-.61,.016],[-.11,.124],[.13,.173],[.159,.177],[.36,.14],[.46,.039]]
    const layers=rings.map(([dy,r])=>Array.from({length:7},(_,i)=>{
      const a=i*Math.PI*2/7
      const size=r*(.76+.36*rnd())
      return [x+h*(Math.cos(a)*size+dy*.11),y+h*(dy+(rnd()-.5)*r*.32),z+h*Math.sin(a)*size]
    }))
    for(let j=1;j<layers.length;j++)for(let i=0;i<7;i++){
      const k=(i+1)%7, a=layers[j-1], b=layers[j]
      const light=(.5+.5*rnd())*(.25+.75*Math.max(0,-Math.sign(x)*Math.cos((i+.5)*Math.PI*2/7)))
      const tint=j===3 ? [1,.7,.18] : [.12+.67*light,.063+.23*light,.09+.035*light]
      for(const v of [a[i],b[i],b[k],a[i],b[k],a[k]]){
        points.push(...v)
        colors.push(...tint)
        phase.push(x)
      }
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1))
  return new THREE.Mesh(geometry,new THREE.ShaderMaterial({
    uniforms,vertexColors:true,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute float phase;
      uniform float clock;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        p.y+=.14*sin(clock*1.14+phase*3.);
        tint=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}`
  }))
}

export function createPortalFx(arch,view,seeds){
  const uniforms={
    view:{value:view},etch:{value:engraving()},seeds,clock:{value:0},travel:{value:0},shift:{value:0},
    width:{value:radius},spring:{value:spring},crown:{value:crown},reveal:{value:0}
  }
  const gate=new THREE.Mesh(new THREE.PlaneGeometry(2*radius,height),new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,toneMapped:false,vertexShader:plane,fragmentShader:windowShader
  }))
  gate.position.y=height/2
  arch.add(gate)
  for(const sign of [-1,1]){
    const aura=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShaderMaterial({
      ...additive,uniforms,vertexShader:plane,fragmentShader:halo
    }))
    aura.rotation.y=sign===1?0:Math.PI
    aura.position.set(0,5,.81*sign)
    arch.add(aura)
  }
  const rnd=random(428)
  arch.add(flames(uniforms,rnd),embers(uniforms,rnd),shards(uniforms,rnd))
  return uniforms
}
