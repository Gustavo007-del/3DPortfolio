"""Build the exit courtyard. Run in a fresh headless Blender process with -b -P."""
import bpy
import math
import random
import sys
from collections import defaultdict
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "public" / "models" / "terrace"
DEST.mkdir(parents=True, exist_ok=True)
rng = random.Random(819)
U = rng.uniform
HALL = "--hall" in sys.argv
COMPACT = HALL or "--compact" in sys.argv
leaf_counts = defaultdict(int)
TAU = math.tau
sin, cos = math.sin, math.cos
bpy.ops.wm.read_factory_settings(use_empty=True)

# XY is the ground plane in Blender. Positive Y leads away from the house.
# One mesh per finish keeps thousands of small individual parts cheap to draw.
class Batch:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []
        self.leaf_uv = {}
    def append(self, points, faces, colors):
        offset = len(self.vertices)
        self.vertices.extend(points)
        self.faces.extend([tuple(offset + v for v in f) for f in faces])
        self.colors.extend(colors)

batches = defaultdict(Batch)

def toned(rgb, factor):
    return tuple(min(1, v * factor) for v in rgb)

def add(name, points, faces, color, shades=None):
    shades = shades if shades is not None else [1] * len(points)
    batches[name].append(points, faces, [toned(color, s) for s in shades])

STONE = (.68,.60,.48)
OAK = (.45,.32,.21)
BRONZE = (.095,.13,.10)
BARK = (.23,.17,.115)
CLAY = (.43,.18,.09)
IVORY = (.9,.79,.59)
SOIL = (.117,.082,.051)

def box(name, center, sizes, color, angle=0, bevel=0):
    # Four rings form a small chamfer that catches the sunlight along each edge.
    x,y,z = center
    a,b,h = [v/2 for v in sizes]
    edge = min(bevel,a*.35,b*.35,h*.35)
    rings = [(a-edge,b-edge,-h),(a,b,-h+edge),(a,b,h-edge),(a-edge,b-edge,h)] if edge else [(a,b,-h),(a,b,h)]
    verts = []
    for w,d,level in rings:
        for dx,dy in [(-w,-d),(w,-d),(w,d),(-w,d)]:
            verts.append((x+dx*cos(angle)-dy*sin(angle), y+dx*sin(angle)+dy*cos(angle), z+level))
    faces=[(3,2,1,0)]
    for j in range(len(rings)-1):
        for i in range(4):
            a0=4*j+i
            b0=4*j+(i+1)%4
            faces.append((a0,b0,b0+4,a0+4))
    faces.append(tuple(range(len(verts)-4,len(verts))))
    add(name,verts,faces,color)

def tube(name, start, end, r1, r2, color, sides=8):
    a,b=Vector(start),Vector(end)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    pts=[tuple(p+r*(u*cos(i*TAU/sides)+v*sin(i*TAU/sides))) for p,r in ((a,r1),(b,r2)) for i in range(sides)]
    faces=[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    faces.append(tuple(range(sides,2*sides)))
    add(name,pts,faces,color)

def lathe(name,x,y,z,profile,color,sides=36):
    vs=[(x+r*cos(i*TAU/sides),y+r*sin(i*TAU/sides),z+h) for r,h in profile for i in range(sides)]
    fs=[(j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i)
        for j in range(len(profile)-1) for i in range(sides)]
    add(name,vs,fs,color)

def leaf(base,angle,length,width,rise,arch,color,name="Leaves"):
    # An asymmetric, folded blade with a raised midrib and bowed silhouette.
    leaf_counts[name] += 1
    if COMPACT:
        stride = 3 if name == "Crown" else 2
        if leaf_counts[name] % stride: return
        width *= 1.38
    x,y,z=base
    pts=[]
    blade = [(0,.08),(.52,1),(1,.012)] if COMPACT else [(0,.08),(.3,.85),(.62,1),(.84,.65),(1,.012)]
    for t,w in blade:
        reach=length*t
        h=z+rise*t+sin(t*math.pi)*arch
        for across in [-1,0,1]:
            dx=width*w*across
            pts.append((x+cos(angle)*reach-sin(angle)*dx, y+sin(angle)*reach+cos(angle)*dx,
                        h+(.23*width*w if across==0 else 0)))
    fs=[(j*3+i,j*3+i+1,j*3+i+4,j*3+i+3) for j in range(len(blade)-1) for i in range(2)]
    offset = len(batches[name].vertices)
    for j,(t,w) in enumerate(blade):
        for i in range(3):
            batches[name].leaf_uv[offset+j*3+i] = (.5+(i-1)*w*.49,t)
    add(name,pts,fs,color,[shade*(.62+.38*t) for t,_ in blade for shade in [.81,1.08,.97]])

def urn(x,y,scale):
    prof=[(.19,0),(.21,.035),(.18,.08),(.22,.14),(.32,.32),(.35,.44),(.34,.51),(.29,.63),
          (.285,.67),(.33,.68),(.345,.71),(.335,.735),(.291,.735),(.28,.69),(.25,.61)]
    lathe("Terracotta",x,y,0,[(r*scale,h*scale) for r,h in prof],CLAY)
    for h in [.30,.325,.48,.50,.53]:
        r=.325 if h<.4 else .343
        lathe("Terracotta",x,y,0,[(r*scale,h*scale),((r+.005)*scale,(h+.008)*scale)],toned(CLAY,.83))
    tube("Earth",(x,y,.59*scale),(x,y,.625*scale),.262*scale,.262*scale,SOIL,32)
    for j in range(33):
        a=j*2.4+U(-.08,.08)
        leaf((x+.05*cos(a),y+.05*sin(a),.625*scale),a,U(.19,.49)*scale,U(.022,.048)*scale,
             U(.06,.57)*scale,U(.07,.19)*scale,toned((.19,.32,.13),U(.65,1.25)))

def path_x(y):
    return 1.1*sin((y-6)*.40)-.09*(y-6)

# Sandstone setts with tight mortar joints and staggered seams.
box("Earth",(0,3.4,-.13),(7.84,6.8,.18),(.30,.25,.19))
for row in range(10):
    left=-3.9
    while left<3.89:
        length=min(U(.91,1.72),3.9-left)
        box("Limestone",(left+length/2,.34+row*.68,-.038),(max(.025,length-.012),.668,.076),
            toned(STONE,U(.81,1.13)),bevel=.009)
        left+=length
if HALL: batches.clear()
def edge_point(y, across):
    slope = .44*cos((y-6)*.40)-.09
    normal_scale = 1/math.sqrt(1+slope*slope)
    return (path_x(y)+normal_scale*across,y-slope*normal_scale*across)
for j in range(20):
    start = 6.81+j*.54
    for side in [-1,1]:
        lo,hi = (-.84,-.006) if side<0 else (.006,.84)
        corners = [edge_point(y,x) for y,x in [(start,lo),(start,hi),(start+.529,hi),(start+.529,lo)]]
        points = [(x,y,z) for z in [-.152,-.038] for x,y in corners]
        add("Limestone",points,[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
            toned(STONE,U(.71,1.07)))

# Dark mulched beds follow the walk. A small irregular margin interrupts the
# grass line and gives the planted stems a believable place to emerge from.
for side in [-1,1]:
    pts=[]
    for i in range(47):
        y=6.82+i*.245
        poolside=not HALL and side==1 and y<12
        edge=.98 if poolside else 3.75+.42*sin(y*1.8)
        inner=.90 if poolside else 1.02+.10*sin(y*1.3)
        for across in [inner,edge]:
            x=path_x(y)+side*across
            pts.append((x,y,-.145))
    faces=[(i,i+1,i+3,i+2) if side==1 else (i+2,i+3,i+1,i) for i in range(0,len(pts)-2,2)]
    add("Mulch",pts,faces,(.30,.20,.115))

if HALL:
    hall_beds = batches
    batches = defaultdict(Batch)

# Timber pergola with individual joints, bronze shoes and exposed fixing pins.
for x in [-2.9,2.9]:
    for y in [1,6]:
        box("Timber",(x,y,1.94),(.18,.18,3.88),OAK,bevel=.012)
        box("Bronze",(x,y,.10),(.194,.194,.20),BRONZE,bevel=.007)
        for h in [.12,3.68]:
            tube("Bronze",(x,y-.106,h),(x,y-.092,h),.019,.019,BRONZE)
    box("Timber",(x,3.52,3.86),(.205,5.91,.25),OAK,bevel=.015)
for j in range(11):
    box("Timber",(0,.81+j*.54,4.04),(6.63,.095,.22),toned(OAK,U(.86,1.07)),bevel=.012)

# Garden bench: cast-metal trestles, individually eased teak seat and back slats.
for y in [4.0,5.58]:
    for x in [-2.64,-2.05]:
        tube("Bronze",(x,y,.015),(x+(x+2.35)*-.22,y,.48),.037,.029,BRONZE)
    tube("Bronze",(-2.61,y,.39),(-2.01,y,.39),.035,.035,BRONZE)
    tube("Bronze",(-2.61,y,.4),(-2.73,y,1.01),.03,.027,BRONZE)
for i in range(6):
    box("Timber",(-2.63+i*.108,4.80,.456),(.09,2.05,.09),toned(OAK,1.18),bevel=.012)
for i in range(4):
    box("Timber",(-2.62-i*.023,4.80,.63+i*.108),(.055,2.05,.088),OAK,bevel=.009)
urn(-3.14,6.61,1.31)
urn(-2.54,6.76,.75)
urn(3.16,5.76,1.06)

# Long reflecting basin with a spout and a hand-jointed stone coping.
px,py=2.85,9.25
box("Basalt",(px,py,.065),(1.86,4.66,.40),(.13,.15,.14),bevel=.035)
for side in [-1,1]:
    for j in range(5):
        box("Limestone",(px+side*.895,py-1.90+j*.95,.29),(.17,.938,.105),toned(STONE,.75),bevel=.014)
    box("Limestone",(px,py+side*2.32,.29),(1.63,.16,.105),toned(STONE,.78),bevel=.014)
box("Basalt",(px,11.65,.48),(.74,.32,1.20),(.21,.225,.20),bevel=.022)
tube("Bronze",(px,11.52,.89),(px,11.19,.89),.043,.043,BRONZE,16)

# Brick garden wall, limestone springers and radiating voussoirs around the gate.
gate_x=path_x(17.4)
gate_y=17.8
for side in [-1,1]:
    for row in range(7):
        for col in range(10):
            x=gate_x+side*(1.13+.27+col*.55+(row%2)*.23)
            box("Brick",(x,gate_y,-.035+row*.19),(.538,.34,.179),
                toned((.43,.28,.19),U(.65,1.21)),bevel=.008)
    for k in range(7):
        box("Limestone",(gate_x+side*1.07,gate_y,.08+k*.265),(.41,.53,.258),
            toned(STONE,U(.82,1.06)),bevel=.012)
    box("Limestone",(gate_x+side*1.07,gate_y,1.835),(.53,.60,.12),STONE,bevel=.015)
    for col in range(10):
        box("Limestone",(gate_x+side*(1.44+col*.56),gate_y,1.22),(.554,.46,.105),toned(STONE,.81),bevel=.01)
for i in range(21):
    angles=[i*math.pi/21+.003,(i+1)*math.pi/21-.003]
    ring=[(gate_x+r*cos(a),1.89+r*sin(a)) for r,a in [(.866,angles[0]),(1.27,angles[0]),(1.27,angles[1]),(.866,angles[1])]]
    pts=[(x,y,z) for y in [gate_y-.26,gate_y+.26] for x,z in ring]
    add("Limestone",pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],toned(STONE,U(.82,1.08)))
for i in range(-6,7):
    x=gate_x+i*.128
    top=1.74+.61*(1-(i/7)**2)
    tube("Bronze",(x,gate_y,-.09),(x,gate_y,top),.015,.015,BRONZE)
    tube("Bronze",(x,gate_y,top),(x,gate_y,top+.12),.039,.001,BRONZE)
for z in [.16,1.46,1.58]:
    box("Bronze",(gate_x,gate_y,z),(1.73,.045,.038),BRONZE)

def tree(x,y,height,spread):
    trunk=Vector((x,y,-.14))
    def branch(start,direction,length,radius,level):
        tip=start+direction*length
        tube("Bark",start,tip,radius,radius*.65,BARK,8 if level<2 else 5)
        if level==4:
            for j in range(22):
                p=start.lerp(tip,U(.05,1.15))
                a=U(0,TAU)
                p.x+=cos(a)*U(.02,.19); p.y+=sin(a)*U(.02,.19)
                leaf(p,a,U(.14,.30),U(.029,.062),U(-.08,.13),.055,
                     toned((.16,.29,.073),U(.48,1.50)),"Crown")
            return
        count=4 if level<2 else 3
        offset=U(0,TAU)
        for j in range(count):
            a=offset+TAU*j/count+U(-.32,.32)
            vec=(direction*.42+Vector((cos(a)*spread,sin(a)*spread,U(.18,.95)))).normalized()
            branch(start.lerp(tip,U(.56,1)),vec,length*U(.66,.85),radius*.49,level+1)
    branch(trunk,Vector((.08,-.06,1)).normalized(),height*.38,height*.021,0)

if HALL:
    batches = hall_beds
    leaf_counts.clear()
tree(-4.15,9.8 if HALL else 8.7,6.0,1.22)
tree(5.6,13.6,5.8,1.16)
tree(-6.5,19.7,5.5,1.35)

# Ferns, arching grass, hostas and salvia along a staggered mixed border.
def fern(x,y,s):
    for j in range(6):
        a=j*TAU/6+U(-.35,.35)
        length=s*U(.44,.74)
        for k in range(1,9):
            t=k/9
            h=-.10+s*(.60*sin(t*1.8)+.04)
            p=(x+cos(a)*length*t,y+sin(a)*length*t,h)
            for side in [-1,1]:
                leaf(p,a+side*.83,s*.19*(1-.76*t),s*.023*(1-.65*t),.028,.011,
                     toned((.15,.29,.082),U(.78,1.2)))

def salvia(x,y,s):
    for _ in range(8):
        a=U(0,TAU); r=U(.02,.27)*s
        sx=x+r*cos(a); sy=y+r*sin(a)
        h=s*U(.41,.87)
        tube("Leaves",(x,y,-.11),(sx,sy,h),.009,.004,(.13,.22,.085),4)
        for j in range(6):
            z=h-j*.032*s; w=(.014+j*.002)*s
            tube("Blossom",(sx,sy,z-w*.65),(sx,sy,z+w*.6),w,w*.55,
                 toned((.48,.29,.63),U(.75,1.2)),5)
for side in [-1,1]:
    for j in range(77):
        y=U(6.9,18.5); x=path_x(y)+side*U(1.30,3.95)
        if not HALL and 1.55<x<4.15 and 6.55<y<12.05: continue
        scale=U(.68,1.26)
        if j%5==0:
            fern(x,y,scale)
        elif j%5==1:
            salvia(x,y,scale)
        else:
            grassy=j%5==2
            tone=(.36,.37,.14) if grassy else (.14,.31,.135)
            for k in range(24 if grassy else 13):
                a=k*2.4+U(-.23,.23)
                leaf((x,y,-.14),a,U(.19,.58)*scale,U(.008,.020) if grassy else U(.045,.115),
                     U(.18,.64)*scale,scale*U(.12,.28),toned(tone,U(.75,1.25)))

if HALL:
    for side in (-1,1):
        for i in range(16):
            fern(side*U(4.1,7.8),U(7.1,10.8),U(.8,1.6))
    hall_plants = batches
    batches = defaultdict(Batch)

# Low path lanterns with louvered shades and frosted light cores.
for y in [7.4,10.7,14.1,16.5]:
    x=path_x(y)-1.17
    lathe("Bronze",x,y,-.13,[(.11,0),(.12,.03),(.058,.065),(.047,.53),(.10,.55)],BRONZE,16)
    lathe("Opal",x,y,-.13,[(.079,.55),(.079,.70)],IVORY,16)
    for h in [.55,.60,.65,.70]:
        lathe("Bronze",x,y,-.13,[(.10,h),(.11,h+.012),(.08,h+.024)],BRONZE,16)

# Short returns enclose the garden. Batch the brick courses and dressed coping
# into the original wall finishes, including the outdoor project hanging bay.
def garden_wall(cx, cy, columns, courses, angle):
    for row in range(courses):
        span=columns*.55
        left=-span/2
        while left<span/2-.01:
            length=min(.275 if row%2 and left==-span/2 else .55,span/2-left)
            d=left+length/2
            box("Brick",(cx+d*cos(angle),cy+d*sin(angle),-.045+row*.19),
                (length-.01,.32,.182),toned((.44,.28,.18),U(.85,1.13)),angle)
            left+=length
    for col in range(columns):
        d=(col-(columns-1)/2)*.55
        box("Limestone",(cx+d*cos(angle),cy+d*sin(angle),courses*.19-.082),
            (.544,.43,.105),toned(STONE,.85),angle,.009)

garden_wall(4.68,12.7,12,12,0)
garden_wall(7.85,15.22,9,7,math.pi/2)
garden_wall(-7.65,13.4,16,6,math.pi/2)

# Attach meter-scaled, box-projected UVs and linear vertex tints. Linked image
# maps are assigned by the web scene so existing gallery downloads are shared.
if HALL: batches = hall_plants
all_verts,all_faces=[],[]
for name,b in batches.items():
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(b.vertices,[],b.faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.use_backface_culling=name not in ("Crown","Leaves","Blossom")
    bsdf=next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    attr=mat.node_tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name="Tint"
    mat.node_tree.links.new(attr.outputs["Color"],bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value=.78
    mesh.materials.append(mat)
    colors=mesh.color_attributes.new(name="Tint",type="BYTE_COLOR",domain="POINT")
    colors.data.foreach_set("color",[c for rgb in b.colors for c in (*rgb,1)])
    uv=mesh.uv_layers.new(name="Surface")
    uv_values=[0.]*(len(mesh.loops)*2)
    for f in mesh.polygons:
        nx,ny,nz=map(abs,f.normal)
        for li in f.loop_indices:
            x,y,z=b.vertices[mesh.loops[li].vertex_index]
            if name=="Timber":
                coords=(y,x+z) if nz>.5 or nx>.5 else (x,z)
            else:
                coords=(x,y) if nz>=max(nx,ny) else ((y,z) if nx>ny else (x,z))
            uv_values[2*li:2*li+2]=b.leaf_uv.get(mesh.loops[li].vertex_index,coords)
        f.use_smooth=name in ("Terracotta","Bark","Leaves","Crown","Blossom","Opal")
    uv.data.foreach_set("uv",uv_values)
    offset=len(all_verts)
    all_verts.extend(b.vertices)
    all_faces.extend([tuple(v+offset for v in f) for f in b.faces])

# Bake sunlight and sky occlusion into a shared ground-space shadow map. This
# also gives low-end devices contact shadows without a real-time shadow pass.
if HALL or not COMPACT:
    tree_bvh=BVHTree.FromPolygons(all_verts,all_faces)
    size=512
    pixels=[]
    light=Vector((-0.82,.51,1.05)).normalized()
    for j in range(size):
        y=(j+.5)/size*24
        for i in range(size):
            x=(i+.5)/size*32-16
            # Sample just above the local paving or lawn, below the planting.
            z=.015 if abs(x)<3.91 and y<6.8 else (.013 if abs(x-path_x(y))<1.05 and 6.8<y<17.7 else -.14)
            p=Vector((x,y,z))
            occ=.0
            for dx,dy in [(-.034,0),(.026,.021),(0,-.023)]:
                if tree_bvh.ray_cast(p,light+Vector((dx,dy,0)),18)[0] is not None: occ+=.16
            for dx,dy in [(.6,.4),(-.48,-.61),(.45,-.54),(-.47,.53)]:
                hit=tree_bvh.ray_cast(p,Vector((dx,dy,.65)),1.25)[3]
                if hit is not None: occ+=.067*(1-hit/1.25)
            value=max(.24,1-occ)
            pixels.extend((value,value,value,1))
    shadow=bpy.data.images.new("Ground irradiance",width=size,height=size,alpha=False)
    shadow.colorspace_settings.name="Non-Color"
    shadow.pixels.foreach_set(pixels)
    shadow.filepath_raw=str(DEST/("hall-shade.png" if HALL else "courtyard-shade.png"))
    shadow.file_format="PNG"
    shadow.save()
bpy.ops.export_scene.gltf(filepath=str(DEST/("hall.glb" if HALL else "courtyard-mobile.glb" if COMPACT else "courtyard.glb")),export_format="GLB",
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=14)
print("Wrote courtyard:",len(batches),"batches,",len(all_faces),"source faces")
