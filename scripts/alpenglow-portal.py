"""Build the freestanding gateway in local metres. Run in background Blender with --factory-startup."""
import bpy, bmesh, random, json, math, subprocess, sys
from mathutils import Vector
from math import pi, sin, cos, radians
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError('Run in background mode.')
root = Path(__file__).resolve().parents[1]
out = root/'assets/blender/alpenglow/Portal.blend'
model = root/'public/alpenglow/models/portal.glb'
if out.exists() or model.exists():
    raise FileExistsError('Move both Portal.blend and portal.glb before regenerating.')
spec = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {portal} from './components/Space/alpenglow/site.js'; console.log(JSON.stringify(portal))"],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(7729)
scene=bpy.context.scene
scene.name='Ridge | The project portal'
scene.unit_settings.system='METRIC'
r=spec['radius']
spring=spec['spring']
length=spec['run']
grade=spec['grade']
span=spec['width']/2
parts={}
def material(name,rgb,metal=0,rough=.84,glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if glow:
        p.inputs['Emission Color'].default_value=(*rgb,1)
        p.inputs['Emission Strength'].default_value=glow
    return m

ashlar=material('Travertine',(.91,.81,.65))
paving=material('Flagstones',(.66,.67,.64))
wood=material('Carved oak',(.62,.32,.16),0,.6)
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
    # Local box projection keeps the grain vertical as the door swings open.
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
    points=[(rad*cos(t),spring+rad*sin(t)) for rad,direction in [(ri,1),(ro,-1)]
            for t in ([a+(c-a)*i/n for i in range(n+1)][::direction])]
    return prism(name,points,y-d/2,y+d/2,m,b,tint,True)
def medallion(name,x,y,z,radius,mat):
    points=[(x+radius*cos(i*pi/8),z+radius*sin(i*pi/8)) for i in range(16)]
    return prism(name,points,y-.012,y+.012,mat,.003,1,True)

collection('01 | Worn limestone path')
# Alternate two and three uneven stones. Each row shares its cut line with
# the next, so a joint always follows the slope and cannot flicker.
rows=14
end=length+.46
def joint(i,x):
    return .31+(end-.31)*i/rows+sin(x*3.4+i*2.7)*.041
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
        for v in p.data.vertices:v.co.z-=v.co.y*grade
for sign in [-1,1]:
    for j in range(49):
        d=rng.uniform(.52,end)
        x=sign*rng.uniform(.9,1.14)
        size=rng.uniform(.018,.083)
        pts=[(x+size*cos(i*pi/3),-d+.81*size*sin(i*pi/3)) for i in range(6)]
        prism('Gravel',pts,grade*d-.057,grade*d+size*.59,paving,.007,rng.uniform(.35,.78))
collection('02 | Threshold and voussoirs')
box('Threshold',0,0,.015,2.41,.606,.17,paving,.024)
for s in (-1,1):
    x=s*(r+.15)
    box('Foot',x,0,.094,.55,.63,.38,ashlar,.028,.73)
    box('Plinth',x,0,.318,.49,.56,.087,ashlar,.013)
    for j in range(4):
        box('Jamb',x,0,.536+j*.331,.344,.405,.328,ashlar,.011,rng.uniform(.73,1))
    for y in [-.21,.21]:
        box('Bronze reveal',s*(r+.06),y,1.025,.044,.042,1.39,gold,.008)
        box('Reeded edge',s*(r+.255),y,1.025,.056,.056,1.39,ashlar,.012)
    box('Collar',x,0,1.69,.38,.46,.059,gold,.006)
    box('Capital',x,0,1.776,.464,.545,.116,ashlar,.013)
    box('Abacus',x,0,1.844,.514,.58,.037,gold,.004)
    box('Light seam',s*(r-.018),0,.955,.028,.22,1.797,light,.004)
for j in range(15):
    key=j==7
    arc('Keystone' if key else 'Arch block',j*pi/15+.003,(j+1)*pi/15-.003,
        r-.026 if key else r,r+(.439 if key else .335),.56 if key else .423,ashlar,.009,5,rng.uniform(.73,1))
arc('Brass intrados',0,pi,r-.016,r+.052,.451,gold,.007,48)
arc('Arch light',0,pi,r-.036,r-.014,.24,light,.004,48)
arc('Arch moulding',0,pi,r+.28,r+.318,.475,ashlar,.009,48)
for sign in [-1,1]:
    medallion('Sun disc',0,sign*.296,spring+r+.176,.126,gold)
    star=[((.107 if i%2==0 else .033)*cos(i*pi/8),spring+r+.176+(.107 if i%2==0 else .033)*sin(i*pi/8)) for i in range(16)]
    prism('Compass rose',star,sign*.318-.006,sign*.318+.006,light,.001,1,True)
for s in [-1,1]:
    collection('03 | Left door' if s<0 else '04 | Right door')
    pivot=bpy.data.objects.new('Hinge',None)
    current.objects.link(pivot)
    pivot.location=(r*s,-.12,0)
    pivot.rotation_euler.z=-s*radians(180-spec['swing'])
    # Each board follows the curvature of the lintel when the leaves close.
    for j in range(7):
        a=j/7*(r-.036)+.006
        c=(j+1)/7*(r-.036)+.002
        top=lambda u:spring+math.sqrt(max(0,r*r-(r-u)**2))-.046
        outline=[(s*a,.221),(s*c,.221)]+[(s*u,top(u)) for u in (c,(c+a)/2,a)]
        prism('Oak stave',outline,-.047,.047,wood,.006,rng.uniform(.65,.97),True)
    for x in [.054,r-.086]:
        box('Stile',s*x,0,1.037,.097,.145,1.678,wood,.008)
    for z in [.29,.93,1.769]:
        box('Cross rail',s*.5,0,z,.97,.135,.113,wood)
        for face in (-1,1):
            box('Strap',s*.399,face*.079,z,.78,.027,.055,iron,.006)
            for at in [.066,.321,.666]:
                medallion('Rivet',s*at,face*.098,z,.019,gold)
            medallion('Strap rose',s*.77,face*.082,z,.053,iron)
        box('Hinge cap',s*.013,0,z,.079,.154,.181,gold,.012)
    for face in (-1,1):
        medallion('Rosette',s*.888,face*.092,1.081,.069,gold)
        box('Handle',s*.888,face*.131,1.081,.038,.072,.169,gold,.012)
        for sign in (-1,1):
            stripe=box('Carved chevron',s*(.493+sign*.17),face*.055,1.351,.455,.031,.055,wood,.005)
            for v in stripe.data.vertices:
                v.co.z-=sign*(s*v.co.x-(.493+sign*.17))*.77
    for ob in current.objects:
        if ob!=pivot:ob.parent=pivot

# Save individually editable pieces, with the same local textures used by the web app.
images={ashlar:'textures/hall/concrete_floor-Diffuse.webp',paving:'textures/hall/concrete_floor-Diffuse.webp',wood:'textures/house/wood_table_001/diff.jpg'}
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
bpy.ops.export_scene.gltf(filepath=str(model),export_format='GLB',export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',export_yup=True)
print('Saved',out,model)

