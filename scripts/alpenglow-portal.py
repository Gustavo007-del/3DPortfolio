"""Build the freestanding gateway in local metres. Run in background Blender with --factory-startup."""
import bpy, bmesh, random, json, math, subprocess, sys
from math import pi, sin, cos
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError('Run in background mode.')
root = Path(__file__).resolve().parents[1]
out = root/'assets/blender/alpenglow/Portal.blend'
model = root/'public/alpenglow/models/portal.glb'
if '--staging' in sys.argv:
    stage=root/'build/solstice'
    stage.mkdir(parents=True,exist_ok=True)
    out=stage/'Portal.blend'
    model=stage/'portal.glb'
if out.exists() or model.exists():
    raise FileExistsError('Move both Portal.blend and portal.glb before regenerating.')
spec = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    """import {portal,pathX,pathY} from './components/Space/alpenglow/site.js'
    const rows=Array.from({length:Math.ceil((portal.run+2)*100)},(_,i)=>{
      const z=portal.z+i/100
      return [pathX(z)-portal.x,pathY(z)-portal.y]
    })
    console.log(JSON.stringify({...portal,rows}))"""],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(7729)
scene=bpy.context.scene
scene.name='Ridge | The project portal'
scene.unit_settings.system='METRIC'
r=spec['radius']
spring=spec['spring']
length=spec['run']
crown=spec['crown']
def path(d):
    u=max(0,d*100)
    i=int(u)
    a,b=spec['rows'][i:i+2]
    return tuple(a[k]+(b[k]-a[k])*(u-i) for k in (0,1))
span=spec['width']/2
parts={}
def material(name,rgb,metal=0,rough=.84,glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    if m.node_tree is None:m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if glow:
        p.inputs['Emission Color'].default_value=(*rgb,1)
        p.inputs['Emission Strength'].default_value=glow
    return m

ashlar=material('Basalt',(.126,.077,.066))
paving=material('Flagstones',(.66,.67,.64))
bronze=material('Relief',(.36,.135,.057),.34,.5)
iron=material('Blackened iron',(.064,.048,.036),.45,.57)
gold=material('Antique brass',(.8,.43,.13),.53,.35)
light=material('Sun inlay',(1,.64,.21),.15,.38,1.55)
def collection(name):
    global current
    current=bpy.data.collections.new(name)
    scene.collection.children.link(current)

def make(name,verts,faces,mat,bevel=.009,tint=1):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=2 if bevel>.013 else 1,affect='EDGES',clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    uv=mesh.uv_layers.new(name='Surface')
    # Project the grain along each block's longest face.
    u0,v0=rng.random(),rng.random()
    for face in mesh.polygons:
        k=max(range(3),key=lambda a:abs(face.normal[a]))
        for i in face.loop_indices:
            x,y,z=mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv=((y if k==0 else x)*.72+u0,(y if k==2 else z)*.54+v0)
    colors=mesh.color_attributes.new(name='Stone tint',type='FLOAT_COLOR',domain='POINT')
    for item in colors.data:item.color=(tint,tint,tint,1)
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh)
    current.objects.link(obj)
    parts.setdefault(mat,[]).append(obj)
    return obj
def prism(name,points,low,high,mat,b=.009,tint=1,vertical=False):
    n=len(points)
    vertices=[(x,t,y) if vertical else (x,y,t) for t in [low,high] for x,y in points]
    faces=[list(range(n)),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return make(name,vertices,faces,mat,b,tint)
def box(name,x,y,z,w,d,h,m,b=.009,tint=1):
    return prism(name,[(x+i*w/2,y+j*d/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],z-h/2,z+h/2,m,b,tint)
def arc(name,a,c,ri,ro,d,m,b=.006,n=4,tint=1,y=0):
    points=[(rad*cos(t),spring+(crown+rad-r)*sin(t)) for rad,direction in [(ri,1),(ro,-1)]
            for t in ([a+(c-a)*i/n for i in range(n+1)][::direction])]
    return prism(name,points,y-d/2,y+d/2,m,b,tint,True)
def medallion(name,x,y,z,radius,mat):
    points=[(x+radius*cos(i*pi/8),z+radius*sin(i*pi/8)) for i in range(16)]
    return prism(name,points,y-.012,y+.012,mat,.003,1,True)

collection('01 | Worn limestone path')
# Alternate two and three uneven stones. Each row shares its cut line with
# the next, so a joint always follows the slope and cannot flicker.
rows=46
end=length+.46
def joint(i,x):
    return .45+(end-.45)*i/rows+sin(x*3.4+i*2.7)*.041
for j in range(rows):
    cuts=[-span,rng.uniform(-.31,.31),span] if j%3 else [-span,-.34,.24,span]
    for a,c in zip(cuts,cuts[1:]):
        x0=a+.012+(rng.uniform(-.08,.04) if a<-.8 else 0)
        x1=c-.012+(rng.uniform(-.04,.08) if c>.8 else 0)
        y0=joint(j,x0)+.011
        y1=joint(j+1,x0)-.011
        y2=joint(j+1,x1)-.011
        y3=joint(j,x1)+.011
        k=rng.uniform(.045,.115)
        outline=[(x0+k,-y0),(x0,-y0-k),(x0,-y1+k*.7),(x0+k*.65,-y1),
                 (x1-k,-y2),(x1,-y2+k),(x1,-y3-k),(x1-k*.7,-y3)]
        p=prism('Paver %02d'%j,outline,-.082,.076+rng.uniform(-.009,.009),paving,.019,rng.uniform(.61,1))
        for v in p.data.vertices:
            dx,rise=path(-v.co.y)
            v.co.x+=dx
            v.co.z+=rise
        p.data.update()
for sign in [-1,1]:
    for j in range(71):
        d=rng.uniform(.52,end)
        dx,rise=path(d)
        x=dx+sign*rng.uniform(span+.04,span+.25)
        size=rng.uniform(.018,.083)
        pts=[(x+size*cos(i*pi/3),-d+.81*size*sin(i*pi/3)) for i in range(6)]
        prism('Gravel',pts,rise-.057,rise+size*.59,paving,.007,rng.uniform(.35,.78))
collection('02 | Basalt gate')
box('Sill',0,0,.01,3.65,.86,.16,paving,.026)
def spire(name,x,y,z,w,h,mat,lean=0):
    # Irregular vertical fractures, with a chipped crown.
    n=7
    verts=[]
    a=rng.random()*pi
    outline=[(cos(i*2*pi/n+a)*rng.uniform(.7,1),sin(i*2*pi/n+a)*rng.uniform(.72,1)) for i in range(n)]
    for t,k in [(0,.74),(.18,1),(.83,.84),(1,.52)]:
        for i,(cx,cy) in enumerate(outline):
            verts.append((x+cx*w*k+t*lean,y+cy*w*k,z+t*h+(rng.uniform(-.11,.04)*min(h,1.5) if t==1 else 0)))
    faces=[list(range(n)),list(range(n*3,n*4))]
    for j in range(3):
        for i in range(n):
            p,q=n*j+i,n*j+(i+1)%n
            faces.append([p,q,q+n,p+n])
    make(name,verts,faces,mat,0,rng.uniform(.49,1))
for s in [-1,1]:
    mid=s*(r+.414)
    box('Heartstone',mid,0,3.19,.85,.97,6.6,ashlar,.037)
    box('Gilded inner channel',s*(r+.036),0,spring/2,.081,1.07,spring,gold,.012)
    box('Light seam',s*(r-.006),0,spring/2,.042,1.12,spring,light,.009)
    for k in range(5):
        p=r+.12+k*.157
        box('Fluted pilaster',s*p,0,3.14,.14,1.04+rng.random()*.25,6.32,bronze if k in (0,3) else ashlar,.018,rng.uniform(.5,1))
    for k in range(8):
        box('Weathered masonry',s*(r+.78),0,.36+k*.82,.4,rng.uniform(.8,1.14),.81,ashlar,.024,rng.uniform(.54,1))
    for i in range(16):
        spire('Fractured edge',s*rng.uniform(2.25,2.49),rng.uniform(-.52,.52),-.24,rng.uniform(.09,.27),rng.uniform(4.4,7.85),ashlar,s*rng.uniform(-.09,.18))
    for h in [.4,1.25,5.98,6.23]:
        box('Bronze tie',mid,0,h,.97,1.31,.077,bronze,.014)
    for i in range(11):
        spire('Broken plinth',s*rng.uniform(1.81,2.79),rng.uniform(-.53,.53),-.25,rng.uniform(.21,.48),rng.uniform(.5,2.31),ashlar,s*.12)
    for face in [-1,1]:
        for i in range(8):
            spire('Buttress',s*rng.uniform(1.68,2.42),face*rng.uniform(.48,.83),-.18,rng.uniform(.16,.33),rng.uniform(.6,1.85),bronze if i==1 else ashlar,s*.11)
        for j in range(8):
            dz=2.04+.48*j
            xx=s*(r+.367)
            prism('Lozenge',[(xx-.123,dz),(xx,dz+.208),(xx+.123,dz),(xx,dz-.208)],face*.65-.035,face*.65+.035,bronze,.008,1,True)
            medallion('Fire opal',xx,face*.70,dz,.042,light if j in (1,6) else gold)
    for i in range(24):
        spire('Talus',s*rng.uniform(1.8,3.05),rng.uniform(-1.05,1.05),-.058,rng.uniform(.03,.28),rng.uniform(.12,.51),ashlar,s*.1)
collection('03 | Vault and gilded ribs')
for i in range(23):
    a=i*pi/23
    c=(i+1)*pi/23
    arc('Vault',a+.002,c-.002,r+.017,r+rng.uniform(.82,.97),rng.uniform(.94,1.21),ashlar,.016,4,rng.uniform(.6,1))
    arc('Gilt keystone',a+.018,c-.018,r+.19,r+.42,1.31,bronze,.009,4)
    for j in range(4):
        t=a+rng.random()*pi/23
        spire('Crown',cos(t)*(r+.71),rng.uniform(-.39,.39),spring+(crown+.57)*sin(t)-.12,
              rng.uniform(.07,.23),rng.uniform(.4,.87),ashlar,cos(t)*.13)
for off,w,deep,mat in [(-.024,.051,1.16,light),(.031,.084,1.21,gold),(.14,.068,1.26,bronze),(.44,.12,1.18,bronze),(.59,.09,1.22,ashlar)]:
    arc('Concentric rib',0,pi,r+off,r+off+w,deep,mat,.009,52)
for face in [-1,1]:
    for i in range(35):
        a=(i+.5)*pi/35
        medallion('Sun stud',(r+.314)*cos(a),face*.677,spring+(crown+.314)*sin(a),.034,gold)
    top=spring+crown+.39
    medallion('Crest',0,face*.72,top,.26,gold)
    medallion('Crest inset',0,face*.74,top,.214,iron)
    star=[((.201 if i%2==0 else .056)*cos(i*pi/8),top+(.201 if i%2==0 else .056)*sin(i*pi/8)) for i in range(16)]
    prism('Evening star',star,face*.76-.008,face*.76+.008,light,.003,1,True)
# Save individually editable pieces, with the same local textures used by the web app.
images={ashlar:'alpenglow/textures/rocky_terrain.jpg',paving:'textures/hall/concrete_floor-Diffuse.webp',bronze:'textures/house/metal_plate/diff.jpg'}
for m,path in images.items():
    tree=m.node_tree
    node=tree.nodes.new('ShaderNodeTexImage')
    node.image=bpy.data.images.load(str(root/'public'/path),check_existing=True)
    tree.links.new(node.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
# Collapse the model to one web draw per material and reuse the site's maps.
for m in images:
    for n in list(m.node_tree.nodes):
        if n.type=='TEX_IMAGE':m.node_tree.nodes.remove(n)
for mat,objects in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:
        ob.select_set(True)
        transform=ob.matrix_world.copy()
        ob.parent=None
        ob.matrix_world=transform
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    bpy.context.object.name=mat.name
bpy.ops.export_scene.gltf(filepath=str(model),export_format='GLB',export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',export_yup=True,
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
print('Saved',out,model)

